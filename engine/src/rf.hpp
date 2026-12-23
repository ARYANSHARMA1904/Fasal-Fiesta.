// Random Forest (regression + classification) written from scratch in C++17.
#pragma once
#include <algorithm>
#include <cmath>
#include <numeric>
#include <random>
#include <thread>
#include <vector>

using Mat = std::vector<std::vector<double>>;

class Tree {
 public:
  struct Node { int f = -1; double t = 0; int l = -1, r = -1; std::vector<double> v; };
  std::vector<Node> nodes;

  // K == 0 -> regression (y = target value); K > 0 -> classification (y = class index 0..K-1)
  void fit(const Mat& X, const std::vector<double>& y, std::vector<int> idx, int K,
           int maxDepth, int minLeaf, int mtry, std::mt19937& g) {
    X_ = &X; y_ = &y; K_ = K; maxD_ = maxDepth; minLeaf_ = minLeaf; mtry_ = mtry; g_ = &g;
    nodes.clear();
    build(idx, 0);
  }
  const std::vector<double>& predict(const std::vector<double>& x) const {
    int i = 0;
    while (nodes[i].f >= 0) i = x[nodes[i].f] <= nodes[i].t ? nodes[i].l : nodes[i].r;
    return nodes[i].v;
  }

 private:
  const Mat* X_ = nullptr; const std::vector<double>* y_ = nullptr;
  int K_ = 0, maxD_ = 12, minLeaf_ = 3, mtry_ = 3; std::mt19937* g_ = nullptr;

  int build(std::vector<int>& idx, int depth) {
    const Mat& X = *X_; const auto& y = *y_;
    int id = (int)nodes.size(); nodes.emplace_back();
    const int m = (int)idx.size();
    auto leaf = [&]() {
      std::vector<double> v;
      if (K_ == 0) { double s = 0; for (int i : idx) s += y[i]; v = {s / m}; }
      else { v.assign(K_, 0.0); for (int i : idx) v[(int)y[i]] += 1; for (auto& p : v) p /= m; }
      nodes[id].v = v; return id;
    };
    if (depth >= maxD_ || m < 2 * minLeaf_) return leaf();

    int nf = (int)X[idx[0]].size();
    std::vector<int> feats(nf); std::iota(feats.begin(), feats.end(), 0);
    std::shuffle(feats.begin(), feats.end(), *g_);
    feats.resize(std::min(mtry_, nf));

    double best = 1e300, bt = 0; int bf = -1;
    for (int f : feats) {
      std::sort(idx.begin(), idx.end(), [&](int a, int b) { return X[a][f] < X[b][f]; });
      std::vector<double> cl(K_, 0.0), cr(K_, 0.0);
      double sl = 0, sql = 0, sr = 0, sqr = 0;
      for (int i : idx) { if (K_ == 0) { sr += y[i]; sqr += y[i] * y[i]; } else cr[(int)y[i]]++; }
      for (int k = 0; k + 1 < m; k++) {
        int i = idx[k]; double yi = y[i];
        if (K_ == 0) { sl += yi; sql += yi * yi; sr -= yi; sqr -= yi * yi; }
        else { cl[(int)yi]++; cr[(int)yi]--; }
        double a = X[i][f], b = X[idx[k + 1]][f];
        if (a == b) continue;
        int nl = k + 1, nr = m - nl;
        if (nl < minLeaf_ || nr < minLeaf_) continue;
        double imp;
        if (K_ == 0) imp = (sql - sl * sl / nl) + (sqr - sr * sr / nr);       // SSE
        else {                                                                  // weighted Gini
          double gl = 0, gr = 0;
          for (int c = 0; c < K_; c++) { gl += cl[c] * cl[c]; gr += cr[c] * cr[c]; }
          imp = (nl - gl / nl) + (nr - gr / nr);
        }
        if (imp < best) { best = imp; bf = f; bt = (a + b) / 2; }
      }
    }
    if (bf < 0) return leaf();
    std::vector<int> L, R;
    for (int i : idx) (X[i][bf] <= bt ? L : R).push_back(i);
    nodes[id].f = bf; nodes[id].t = bt;
    int l = build(L, depth + 1); int r = build(R, depth + 1);
    nodes[id].l = l; nodes[id].r = r;
    return id;
  }
};

class Forest {
 public:
  void fit(const Mat& X, const std::vector<double>& y, int K, int nTrees = 60,
           int maxDepth = 14, int minLeaf = 3, unsigned seed = 42) {
    std::mt19937 g(seed); K_ = K;
    int n = (int)X.size(), nf = (int)X[0].size();
    int mtry = K ? std::max(1, (int)std::sqrt((double)nf)) : std::max(1, nf / 2);
    trees_.assign(nTrees, Tree());
    unsigned nt = std::max(1u, std::thread::hardware_concurrency());
    std::vector<unsigned> seeds(nTrees); for (auto& sd : seeds) sd = g();
    auto work = [&](int from, int to) {          // trees are independent -> train them in parallel
      for (int ti = from; ti < to; ti++) {
        std::mt19937 tg(seeds[ti]); std::uniform_int_distribution<int> pick(0, n - 1);
        std::vector<int> idx(n); for (auto& i : idx) i = pick(tg);   // bootstrap sample
        trees_[ti].fit(X, y, idx, K, maxDepth, minLeaf, mtry, tg);
      }
    };
    std::vector<std::thread> th; int per = (nTrees + nt - 1) / nt;
    for (unsigned k = 0; k < nt; k++) { int a = k * per, b = std::min(nTrees, a + per); if (a < b) th.emplace_back(work, a, b); }
    for (auto& t : th) t.join();
  }
  std::vector<double> perTree(const std::vector<double>& x) const {   // regression
    std::vector<double> o; for (auto& t : trees_) o.push_back(t.predict(x)[0]); return o;
  }
  double predict(const std::vector<double>& x) const {
    auto v = perTree(x); return std::accumulate(v.begin(), v.end(), 0.0) / v.size();
  }
  std::vector<double> proba(const std::vector<double>& x) const {     // classification
    std::vector<double> p(K_, 0.0);
    for (auto& t : trees_) { auto& v = t.predict(x); for (int c = 0; c < K_; c++) p[c] += v[c]; }
    for (auto& q : p) q /= trees_.size();
    return p;
  }
 private:
  std::vector<Tree> trees_; int K_ = 0;
};
