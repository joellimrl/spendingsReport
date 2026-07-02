const Categories = (() => {

  // Full category hierarchy: parent → subcategories
  // Subcategory names match the Category field values in data.csv exactly.
  const HIERARCHY = {
    'Food & Beverage': ['Beverages', 'Café', 'Canteen', 'Delivery', 'Fast Food', 'Food Court', 'Restaurants', 'Snacks', 'Takeaway', 'Water'],
    'Vacation':        ['Accoms', 'Insurance', 'JB', 'Travel'],
    'Transportation':  ['Parking Fees', 'Petrol', 'Taxi', 'Vehicle Maintenance'],
    'Shopping':        ['Army', 'Clothing', 'Electronics', 'Everyday Needs', 'Foods', 'Footwear', 'Sports Stuff'],
    'Health & Fitness':['Dentist', 'Doctor', 'Haircut', 'Health checkup', 'Lasik', 'Personal Care', 'Pharmacy', 'Sports'],
    'Gifts & Donations':['Birthday', 'Charity', 'Children & Babies', 'Christmas', 'Funeral', 'Graduation', 'Marriage', 'Work Gifts'],
    'Entertainment':   ['Applications', 'Bets', 'Board games', 'Drinking', 'Football Matches', 'Karaoke', 'Maple', 'Movies', 'Museum', 'Music', 'Shows', 'Switch', 'Video games'],
    'Education':       ['Books'],
    'Bills & Utilities':['Electricity Bill', 'Gas Bill', 'Internet Bill', 'Phone Bill', 'Rentals', 'Television Bill', 'Water Bill'],
    'Coding':          [],
    'Family':          ['Home Services', 'Pets'],
    'Friends & Lover': [],
    'Home':            [],
    'Other Expense':   [],
  };

  // Reverse map: subcategory → parent
  const SUB_TO_PARENT = {};
  for (const [parent, subs] of Object.entries(HIERARCHY)) {
    // Parent with no subs maps to itself
    if (subs.length === 0) {
      SUB_TO_PARENT[parent] = parent;
    }
    for (const sub of subs) {
      SUB_TO_PARENT[sub] = parent;
    }
  }

  function getParent(categoryName) {
    return SUB_TO_PARENT[categoryName] || 'Other Expense';
  }

  function getParentCategories() {
    return Object.keys(HIERARCHY);
  }

  function getSubcategories(parent) {
    return HIERARCHY[parent] || [];
  }

  const PARENT_NAMES = new Set(Object.keys(HIERARCHY));

  // Display-layer rename rules applied when rendering category names
  const DISPLAY_OVERRIDES = {
    'Insurance': 'Travel Insurance',
  };

  function getDisplayName(categoryName) {
    if (DISPLAY_OVERRIDES[categoryName]) return DISPLAY_OVERRIDES[categoryName];
    // A category whose raw name matches a parent name (but is used as a leaf) gets " misc." suffix
    if (PARENT_NAMES.has(categoryName) && (HIERARCHY[categoryName] || []).length > 0) {
      return categoryName + ' misc.';
    }
    return categoryName;
  }

  // Group a flat array of { category, total, count } objects by parent
  function groupByParent(categoryData) {
    const grouped = {};
    categoryData.forEach(({ name, total, count }) => {
      const parent = getParent(name);
      if (!grouped[parent]) grouped[parent] = { name: parent, total: 0, count: 0, children: [] };
      grouped[parent].total += total;
      grouped[parent].count += count;
      grouped[parent].children.push({ name, total, count });
    });
    return Object.values(grouped).sort((a, b) => b.total - a.total);
  }

  return { HIERARCHY, getParent, getParentCategories, getSubcategories, groupByParent, getDisplayName };
})();
