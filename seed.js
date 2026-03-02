/* ==============================
   SEED SCRIPT — Populate food items
   ============================== */
const db = require('./db');

const foodItems = [
  {
    id: 1,
    name: "Pork Burger",
    category: "burgers",
    weight: "250g",
    price: 255,
    currency: "$",
    image: "images/pork_burger.png",
    ingredients:
      "Sesame burger bun, pork patty, melted cheese, pickles, onions, tomato slices, lettuce, creamy sauce",
  },
  {
    id: 2,
    name: "Alfredo Pizza",
    category: "pizza",
    weight: "250g",
    price: 205,
    currency: "$",
    image: "images/alfredo_pizza.png",
    ingredients:
      "Classic hand-tossed dough, alfredo cream sauce, mozzarella, parmesan, garlic, fresh herbs, mushrooms",
  },
  {
    id: 3,
    name: "California Rolls",
    category: "sushi",
    weight: "257g",
    price: 194,
    currency: "$",
    image: "images/california_rolls.png",
    ingredients:
      "Sushi rice, nori seaweed, imitation crab, avocado, cucumber, sesame seeds, soy sauce",
  },
  {
    id: 4,
    name: "Grilled Sausages",
    category: "hot dogs",
    weight: "300g",
    price: 175,
    currency: "$",
    image: "images/sausages.png",
    ingredients:
      "Premium pork sausages, grilled peppers, tomato relish, mustard, fresh herbs",
  },
  {
    id: 5,
    name: "Pepperoni Pizza",
    category: "pizza",
    weight: "300g",
    price: 290,
    currency: "$",
    image: "images/pepperoni_pizza.png",
    ingredients:
      "Hand-tossed dough, tomato sauce, mozzarella, pepperoni slices, oregano, olive oil",
  },
  {
    id: 6,
    name: "Double Beef Cheeseburger",
    category: "burgers",
    weight: "350g",
    price: 320,
    currency: "$",
    image: "images/double_cheeseburger.png",
    ingredients:
      "Sesame burger bun, two beef patties, melted cheese, pickles, onions, tomato slices, lettuce, creamy sauce",
  },
];

// Write food items to database
db.write('food', foodItems);

console.log('✅ Seeded ' + foodItems.length + ' food items to data/food.json');
console.log('Done!');
