
export const COMMON_CROPS = [
    { name: 'Maize',       varieties: ['Yellow Hybrid', 'White Hybrid', 'Dent Corn', 'Sweet Corn', 'Popcorn', 'Local White'] },
    { name: 'Rice',        varieties: ['NERICA', 'Jasmine', 'Basmati', 'Long Grain', 'IR64', 'Local'] },
    { name: 'Cassava',     varieties: ['TME 419', 'TMS 30572', 'NR 8082', 'Local White', 'Bitter'] },
    { name: 'Yam',         varieties: ['White Yam', 'Yellow Yam', 'Water Yam', 'Local'] },
    { name: 'Sorghum',     varieties: ['Red Sorghum', 'White Sorghum', 'Hybrid'] },
    { name: 'Millet',      varieties: ['Pearl Millet', 'Finger Millet', 'Local'] },
    { name: 'Groundnut',   varieties: ['Spanish', 'Valencia', 'Virginia', 'Runner', 'Local'] },
    { name: 'Soybean',     varieties: ['TGX-1448', 'TGX-1835', 'Local'] },
    { name: 'Beans',       varieties: ['Kidney', 'Black', 'Pinto', 'Green', 'Local'] },
    { name: 'Cowpea',      varieties: ['IT97K-499', 'Local Brown', 'Local White'] },
    { name: 'Tomato',      varieties: ['Roma', 'Cherry', 'Beefsteak', 'Plum', 'Local'] },
    { name: 'Onion',       varieties: ['Red Creole', 'White', 'Yellow', 'Local'] },
    { name: 'Pepper',      varieties: ['Bell', 'Chili', 'Habanero', 'Jalapeno', 'Local'] },
    { name: 'Cabbage',     varieties: ['Green', 'Red', 'Savoy', 'Chinese'] },
    { name: 'Carrot',      varieties: ['Nantes', 'Chantenay', 'Danvers'] },
    { name: 'Cucumber',    varieties: ['Marketmore', 'Pickling', 'English'] },
    { name: 'Okra',        varieties: ['Clemson Spineless', 'Emerald', 'Local'] },
    { name: 'Plantain',    varieties: ['French', 'Horn', 'False Horn', 'Local'] },
    { name: 'Banana',      varieties: ['Cavendish', 'Gros Michel', 'Red', 'Local'] },
    { name: 'Cocoa',       varieties: ['Forastero', 'Criollo', 'Trinitario', 'Hybrid'] },
    { name: 'Coffee',      varieties: ['Arabica', 'Robusta', 'Liberica'] },
    { name: 'Oil Palm',    varieties: ['Tenera', 'Dura', 'Pisifera'] },
    { name: 'Rubber',      varieties: ['RRIM 600', 'GT 1', 'PB 260'] },
    { name: 'Cotton',      varieties: ['Upland', 'Pima', 'Local'] },
    { name: 'Sugarcane',   varieties: ['NCo 376', 'Co 421', 'Local'] },
    { name: 'Sweet Potato',varieties: ['Orange-fleshed', 'White', 'Purple', 'Local'] },
    { name: 'Potato',      varieties: ['Irish', 'Local Red', 'Local White'] },
    { name: 'Watermelon',  varieties: ['Sugar Baby', 'Crimson Sweet', 'Charleston Gray'] },
    { name: 'Pineapple',   varieties: ['Cayenne', 'Queen', 'Smooth Cayenne'] },
    { name: 'Mango',       varieties: ['Kent', 'Keitt', 'Tommy Atkins', 'Local'] },
];

export const CUSTOM_OPTION = '__custom__';

export function getCropNames() {
    return COMMON_CROPS.map(c => c.name);
}

export function getVarietiesForCrop(cropName) {
    const found = COMMON_CROPS.find(
        c => c.name.toLowerCase() === (cropName || '').toLowerCase());
    return found ? found.varieties : [];
}

/** True when the crop name exists in the common list (case-insensitive). */
export function isCommonCrop(name) {
    return COMMON_CROPS.some(
        c => c.name.toLowerCase() === (name || '').toLowerCase());
}