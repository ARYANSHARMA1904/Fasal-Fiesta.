// English / Hindi strings and domain-term translations.
const I18N = {
en: {
 grp_tools:'Farm tools', grp_insights:'Insights', nav_dashboard:'Dashboard', nav_yield:'Yield & Fertilizer', nav_disease:'Disease Scan', nav_price:'Price Forecast', nav_history:'History',
 eng_title:'C++ ML engine', eng_on:'online', eng_off:'offline', hi:'Hi {n},', farmer:'Farmer', search_ph:'Search history', price_est:'Estimated price · {s}',
 scan_title:'Quick scan', scan_sub:'Upload a leaf, get a diagnosis in one click', season_prog:'{s} season progress',
 latest_yield:'Latest yield forecast', fertilizer:'Fertilizer', price:'Price', recommended:'recommended', history:'History', latest_analyses:'Latest analyses', view_all:'View all',
 type_yield:'Yield forecast', type_disease:'Leaf scan', type_price:'Price forecast', completed:'Completed', total_analyses:'Total analyses', this_week:'{n} this week',
 avg_conf:'Fertilizer model confidence', recent_runs:'last {n} forecasts', top_crops:'Most analysed crops & fruits', empty_hist:'No analyses yet. Run your first prediction!', empty_short:'Run a forecast',
 sample_notice:'You are viewing sample history. Run your own analysis, or clear it in History.', unit_tha:'t/ha', unit_q:'per quintal',
 y_title:'Yield & fertilizer', y_sub:'Enter field conditions. The C++ Random Forest predicts the yield and the best fertilizer.',
 crop:'Crop / fruit', soil:'Soil type', f_temperature:'Temperature (°C)', f_humidity:'Humidity (%)', f_moisture:'Soil moisture (%)', f_rainfall:'Rainfall (mm)',
 f_nitrogen:'Nitrogen N (kg/ha)', f_phosphorus:'Phosphorus P (kg/ha)', f_potassium:'Potassium K (kg/ha)', predict:'Predict', sample:'Try sample values',
 grp_crops:'Crops', grp_fruits:'Fruits', est_yield:'Estimated yield', range:'Likely range: {a} – {b}', rec_fert:'Recommended fertilizer', confidence:'Model confidence', also:'Also considered',
 nutrients:'Nutrients (kg/ha)', your_soil:'Your soil', ideal_for:'Ideal for {c}', placeholder_y:'Your forecast will appear here', saved:'Saved to your history',
 note_y:'Indicative estimate. Confirm with a soil test and your local agriculture officer.', working:'Working…',
 d_title:'Leaf disease scan', d_sub:'Upload a clear photo of a single leaf (JPG, PNG or BMP).', drop:'Click or drag a leaf photo here', analyse:'Analyse leaf', likely:'Likely condition',
 treatment:'Treatment suggestions', top_pred:'Top predictions', choose_img:'Choose a leaf image first.', demo_mode:'Demo mode', placeholder_d:'Your diagnosis will appear here',
 note_demo:'Demo mode: estimate from leaf colours only. Add a trained MobileNetV2 model for real predictions.', note_noleaf:'Upload a clear close-up photo of a single leaf.',
 p_title:'Price forecast', p_sub:'Seasonal price estimate (illustrative, not live market data).', state:'State', season:'Season', month:'Month', year:'Year', estimate:'Estimate price',
 est_price:'Estimated price', next_month:'Next month: {t} ({p}%)', rising:'rising', falling:'falling', stable:'stable', price_trend:'Price trend', placeholder_p:'Your price estimate will appear here',
 note_p:'Illustrative seasonal forecast, not live market data.',
 h_title:'History', all:'All', clear_all:'Clear all', confirm_clear:'Delete all your history?', del:'Delete', no_results:'Nothing matches your filters.',
 lbl_crop:'Crop', lbl_soil:'Soil', lbl_temperature:'Temp °C', lbl_humidity:'Humidity %', lbl_moisture:'Moisture %', lbl_rainfall:'Rain mm', lbl_nitrogen:'N', lbl_phosphorus:'P', lbl_potassium:'K', lbl_state:'State', lbl_season:'Season', lbl_month:'Month', lbl_year:'Year', sample_tag:'Sample record',
 a_login:'Log in', a_signup:'Create account', a_name:'Your name', a_email:'Email', a_pass:'Password (min 8 characters)', a_demo:'Try the demo (no sign-up)', or:'or',
 a_pitch_h:'Smarter decisions for every season', a_pitch_p:'Predict yield, choose fertilizer, spot leaf diseases and plan around prices, all in one place.',
 a_f1:'Yield & fertilizer for 15 crops and fruits', a_f2:'Leaf disease scan from a photo', a_f3:'Price forecast and your own saved history',
 a_fine:'Your analyses are saved to your account. Demo accounts are temporary.', a_welcome_login:'Welcome back', a_welcome_signup:'Create your account',
 logout:'Log out', delete_acc:'Delete my account', confirm_del:'Delete your account and all data permanently?', guest_label:'Guest (demo account)', theme:'Toggle theme',
 e_invalid_email:'Enter a valid email address.', e_weak_password:'Password must be at least 8 characters.', e_email_taken:'This email is already registered. Try logging in.',
 e_bad_credentials:'Incorrect email or password.', e_too_many:'Too many attempts. Please try again in a few minutes.', e_name_required:'Please enter your name.',
 e_engine_down:'The ML engine is starting up. Please try again in a few seconds.', e_no_image:'Choose a leaf image first.', e_generic:'Something went wrong. Please try again.'
},
hi: {
 grp_tools:'कृषि उपकरण', grp_insights:'जानकारी', nav_dashboard:'डैशबोर्ड', nav_yield:'उपज और उर्वरक', nav_disease:'रोग जाँच', nav_price:'मूल्य पूर्वानुमान', nav_history:'इतिहास',
 eng_title:'C++ एमएल इंजन', eng_on:'चालू', eng_off:'बंद', hi:'नमस्ते {n},', farmer:'किसान भाई', search_ph:'इतिहास खोजें', price_est:'अनुमानित मूल्य · {s}',
 scan_title:'त्वरित जाँच', scan_sub:'पत्ती की फोटो डालें, तुरंत जाँच पाएँ', season_prog:'{s} मौसम की प्रगति',
 latest_yield:'नवीनतम उपज अनुमान', fertilizer:'उर्वरक', price:'मूल्य', recommended:'सुझाया गया', history:'इतिहास', latest_analyses:'हाल के विश्लेषण', view_all:'सभी देखें',
 type_yield:'उपज अनुमान', type_disease:'पत्ती जाँच', type_price:'मूल्य पूर्वानुमान', completed:'पूर्ण', total_analyses:'कुल विश्लेषण', this_week:'इस सप्ताह {n}',
 avg_conf:'उर्वरक मॉडल की विश्वसनीयता', recent_runs:'पिछले {n} अनुमान', top_crops:'सबसे ज़्यादा जाँची गई फसलें व फल', empty_hist:'अभी कोई विश्लेषण नहीं। अपना पहला अनुमान चलाएँ!', empty_short:'अनुमान चलाएँ',
 sample_notice:'आप नमूना इतिहास देख रहे हैं। अपना विश्लेषण चलाएँ या इतिहास में इसे हटा दें।', unit_tha:'टन/हे.', unit_q:'प्रति क्विंटल',
 y_title:'उपज और उर्वरक', y_sub:'खेत की स्थिति भरें। C++ रैंडम फ़ॉरेस्ट उपज और सही उर्वरक का अनुमान देगा।',
 crop:'फसल / फल', soil:'मिट्टी का प्रकार', f_temperature:'तापमान (°C)', f_humidity:'आर्द्रता (%)', f_moisture:'मिट्टी की नमी (%)', f_rainfall:'वर्षा (मिमी)',
 f_nitrogen:'नाइट्रोजन N (किग्रा/हे.)', f_phosphorus:'फॉस्फोरस P (किग्रा/हे.)', f_potassium:'पोटैशियम K (किग्रा/हे.)', predict:'अनुमान लगाएँ', sample:'नमूना मान भरें',
 grp_crops:'फसलें', grp_fruits:'फल', est_yield:'अनुमानित उपज', range:'संभावित सीमा: {a} – {b}', rec_fert:'सुझाया गया उर्वरक', confidence:'मॉडल की विश्वसनीयता', also:'अन्य विकल्प',
 nutrients:'पोषक तत्व (किग्रा/हे.)', your_soil:'आपकी मिट्टी', ideal_for:'{c} के लिए आदर्श', placeholder_y:'आपका अनुमान यहाँ दिखेगा', saved:'आपके इतिहास में सहेजा गया',
 note_y:'यह केवल एक अनुमान है। मिट्टी की जाँच और स्थानीय कृषि अधिकारी से पुष्टि करें।', working:'प्रक्रिया जारी…',
 d_title:'पत्ती रोग जाँच', d_sub:'एक पत्ती की साफ़ फोटो डालें (JPG, PNG या BMP)।', drop:'पत्ती की फोटो यहाँ क्लिक करें या खींचकर छोड़ें', analyse:'पत्ती जाँचें', likely:'संभावित स्थिति',
 treatment:'उपचार के सुझाव', top_pred:'शीर्ष अनुमान', choose_img:'पहले पत्ती की फोटो चुनें।', demo_mode:'डेमो मोड', placeholder_d:'आपकी जाँच का परिणाम यहाँ दिखेगा',
 note_demo:'डेमो मोड: केवल पत्ती के रंगों से अनुमान। असली अनुमान के लिए प्रशिक्षित MobileNetV2 मॉडल जोड़ें।', note_noleaf:'एक पत्ती की साफ़, नज़दीक से ली गई फोटो डालें।',
 p_title:'मूल्य पूर्वानुमान', p_sub:'मौसमी मूल्य अनुमान (उदाहरण के लिए, लाइव बाज़ार भाव नहीं)।', state:'राज्य', season:'मौसम', month:'माह', year:'वर्ष', estimate:'मूल्य का अनुमान लगाएँ',
 est_price:'अनुमानित मूल्य', next_month:'अगले माह: {t} ({p}%)', rising:'बढ़ता', falling:'घटता', stable:'स्थिर', price_trend:'मूल्य रुझान', placeholder_p:'आपका मूल्य अनुमान यहाँ दिखेगा',
 note_p:'यह उदाहरणात्मक मौसमी अनुमान है, लाइव बाज़ार भाव नहीं।',
 h_title:'इतिहास', all:'सभी', clear_all:'सब हटाएँ', confirm_clear:'क्या आप अपना पूरा इतिहास हटाना चाहते हैं?', del:'हटाएँ', no_results:'फ़िल्टर से कुछ नहीं मिला।',
 lbl_crop:'फसल', lbl_soil:'मिट्टी', lbl_temperature:'तापमान °C', lbl_humidity:'आर्द्रता %', lbl_moisture:'नमी %', lbl_rainfall:'वर्षा मिमी', lbl_nitrogen:'N', lbl_phosphorus:'P', lbl_potassium:'K', lbl_state:'राज्य', lbl_season:'मौसम', lbl_month:'माह', lbl_year:'वर्ष', sample_tag:'नमूना रिकॉर्ड',
 a_login:'लॉग इन', a_signup:'खाता बनाएँ', a_name:'आपका नाम', a_email:'ईमेल', a_pass:'पासवर्ड (कम से कम 8 अक्षर)', a_demo:'डेमो आज़माएँ (बिना साइन-अप)', or:'या',
 a_pitch_h:'हर मौसम के लिए बेहतर निर्णय', a_pitch_p:'उपज का अनुमान लगाएँ, उर्वरक चुनें, पत्तियों के रोग पहचानें और मूल्य के हिसाब से योजना बनाएँ, सब एक जगह।',
 a_f1:'15 फसलों और फलों के लिए उपज व उर्वरक', a_f2:'फोटो से पत्ती रोग की जाँच', a_f3:'मूल्य पूर्वानुमान और आपका अपना इतिहास',
 a_fine:'आपके विश्लेषण आपके खाते में सहेजे जाते हैं। डेमो खाते अस्थायी होते हैं।', a_welcome_login:'वापसी पर स्वागत है', a_welcome_signup:'अपना खाता बनाएँ',
 logout:'लॉग आउट', delete_acc:'मेरा खाता हटाएँ', confirm_del:'क्या आप अपना खाता और सारा डेटा हमेशा के लिए हटाना चाहते हैं?', guest_label:'अतिथि (डेमो खाता)', theme:'थीम बदलें',
 e_invalid_email:'सही ईमेल पता डालें।', e_weak_password:'पासवर्ड कम से कम 8 अक्षरों का होना चाहिए।', e_email_taken:'यह ईमेल पहले से पंजीकृत है। लॉग इन करें।',
 e_bad_credentials:'ईमेल या पासवर्ड गलत है।', e_too_many:'बहुत अधिक प्रयास। कुछ मिनट बाद फिर कोशिश करें।', e_name_required:'कृपया अपना नाम लिखें।',
 e_engine_down:'एमएल इंजन शुरू हो रहा है। कुछ सेकंड बाद फिर कोशिश करें।', e_no_image:'पहले पत्ती की फोटो चुनें।', e_generic:'कुछ गड़बड़ हुई। कृपया फिर कोशिश करें।'
}};

const TERMS_HI = {
 crop:{Rice:'चावल',Wheat:'गेहूं',Maize:'मक्का',Cotton:'कपास',Sugarcane:'गन्ना',Potato:'आलू',Tomato:'टमाटर',Mango:'आम',Banana:'केला',Apple:'सेब',Orange:'संतरा',Grapes:'अंगूर',Pomegranate:'अनार',Papaya:'पपीता',Guava:'अमरूद'},
 soil:{Sandy:'रेतीली',Loamy:'दोमट',Black:'काली',Red:'लाल',Clayey:'चिकनी'},
 state:{Chhattisgarh:'छत्तीसगढ़','Madhya Pradesh':'मध्य प्रदेश',Punjab:'पंजाब',Haryana:'हरियाणा','Uttar Pradesh':'उत्तर प्रदेश',Maharashtra:'महाराष्ट्र',Gujarat:'गुजरात',Karnataka:'कर्नाटक','Tamil Nadu':'तमिलनाडु','West Bengal':'पश्चिम बंगाल',Bihar:'बिहार',Rajasthan:'राजस्थान'},
 season:{Kharif:'खरीफ',Rabi:'रबी',Zaid:'जायद'},
 fert:{Urea:'यूरिया',DAP:'डीएपी','MOP (Potash)':'एमओपी (पोटाश)','Urea + DAP':'यूरिया + डीएपी','NPK 17-17-17':'एनपीके 17-17-17','Organic Compost':'जैविक खाद'},
 disease:{Healthy:'स्वस्थ','Early Blight':'अगेती झुलसा','Late Blight':'पछेती झुलसा','Bacterial Spot':'जीवाणु धब्बा','Powdery Mildew':'चूर्णिल आसिता','Yellow Leaf / Chlorosis':'पीली पत्ती / क्लोरोसिस','No leaf detected':'पत्ती नहीं मिली'}
};
const FERT_ADVICE_HI = {
 'Urea':'नाइट्रोजन कम है। यूरिया को किश्तों में (बुवाई के समय और बाद में) डालें।','DAP':'फॉस्फोरस कम है। बुवाई के समय डीएपी डालें।',
 'MOP (Potash)':'पोटैशियम कम है। बुवाई से पहले एमओपी (पोटाश) डालें।','Urea + DAP':'नाइट्रोजन और फॉस्फोरस कम हैं। यूरिया और डीएपी साथ में डालें।',
 'NPK 17-17-17':'तीनों पोषक तत्व कम हैं। संतुलित एनपीके मिश्रण सबसे उपयुक्त रहेगा।','Organic Compost':'पोषक तत्व पर्याप्त हैं। गोबर की खाद या कम्पोस्ट से मिट्टी की सेहत बनाए रखें।'
};
const DIS_HI = {
 'Healthy':{d:'पत्ती स्वस्थ दिख रही है, रोग के कोई लक्षण नहीं।',t:['नियमित सिंचाई और संतुलित पोषण जारी रखें।','हर कुछ दिनों में फसल की निगरानी करें।']},
 'Early Blight':{d:'फफूंद (अल्टरनेरिया) से होने वाला रोग, पुरानी पत्तियों पर गोल छल्लों वाले भूरे धब्बे।',t:['संक्रमित पत्तियाँ तोड़कर नष्ट करें।','लेबल के अनुसार कॉपर या मैन्कोज़ेब फफूंदनाशी का छिड़काव करें।','ऊपर से सिंचाई न करें और फसल चक्र अपनाएँ।']},
 'Late Blight':{d:'ठंडे, नम मौसम में तेज़ी से फैलने वाले पानी जैसे गहरे धब्बे (फाइटोफ्थोरा)।',t:['संक्रमित पौधों को तुरंत हटाएँ।','लेबल के अनुसार अनुशंसित फफूंदनाशी (जैसे मेटालैक्सिल) लगाएँ।','हवा का प्रवाह बढ़ाएँ और पत्तियों को गीला न रहने दें।']},
 'Bacterial Spot':{d:'जीवाणु से होने वाले छोटे गहरे धब्बे, अक्सर पीले घेरे के साथ।',t:['रोगमुक्त बीज और प्रतिरोधी किस्में चुनें।','कॉपर का छिड़काव फैलाव धीमा कर सकता है।','गीले खेत में काम करने से बचें।']},
 'Powdery Mildew':{d:'पत्ती की सतह पर सफ़ेद या भूरे चूर्ण जैसी फफूंद।',t:['सल्फर आधारित या अनुशंसित फफूंदनाशी का छिड़काव करें।','हवा के लिए घनी शाखाओं की छँटाई करें।','अधिक नाइट्रोजन से बचें।']},
 'Yellow Leaf / Chlorosis':{d:'विषाणु (जैसे लीफ कर्ल) या पोषक तत्वों की कमी से पत्तियों का पीला पड़ना।',t:['मिट्टी की जाँच कराकर पोषक तत्व (N, Fe, Mg) देखें।','विषाणु की आशंका हो तो सफ़ेद मक्खी और माहू नियंत्रित करें।','अधिक प्रभावित पौधे हटा दें।']}
};
const MONTHS = { en:['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'], hi:['जन॰','फ़र॰','मार्च','अप्रै॰','मई','जून','जुला॰','अग॰','सित॰','अक्टू॰','नव॰','दिस॰'] };
