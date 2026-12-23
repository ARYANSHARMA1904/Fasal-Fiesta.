# Optional real dataset
Put a file named `crop_data.csv` here to train on real data instead of the built-in simulator.
Required header (case-insensitive), one row per field/season:

    crop,soil,temperature,humidity,moisture,rainfall,N,P,K,yield,fertilizer

- crop: Rice, Wheat, Maize, Cotton, Sugarcane, Potato, Tomato
- soil: Sandy, Loamy, Black, Red, Clayey
- yield in tonnes/hectare, fertilizer = any label (e.g. Urea, DAP, MOP (Potash))
Rows with unknown crop/soil names are skipped. Delete the file to return to demo data.
