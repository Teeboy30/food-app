/* ==============================
   LOCAL JSON DATABASE HELPER
   ============================== */
const fs = require('fs');
const path = require('path');

const DB_DIR = path.join(__dirname, 'data');

// Ensure data directory exists
if (!fs.existsSync(DB_DIR)) {
  fs.mkdirSync(DB_DIR, { recursive: true });
}

function getFilePath(collection) {
  return path.join(DB_DIR, `${collection}.json`);
}

function read(collection) {
  const filePath = getFilePath(collection);
  if (!fs.existsSync(filePath)) {
    fs.writeFileSync(filePath, '[]', 'utf-8');
    return [];
  }
  try {
    const data = fs.readFileSync(filePath, 'utf-8');
    return JSON.parse(data);
  } catch (err) {
    return [];
  }
}

function write(collection, data) {
  const filePath = getFilePath(collection);
  fs.writeFileSync(filePath, JSON.stringify(data, null, 2), 'utf-8');
}

function findOne(collection, predicate) {
  const items = read(collection);
  return items.find(predicate) || null;
}

function findById(collection, id) {
  return findOne(collection, (item) => item.id === id);
}

function insertOne(collection, doc) {
  const items = read(collection);
  items.push(doc);
  write(collection, items);
  return doc;
}

function updateOne(collection, predicate, updates) {
  const items = read(collection);
  const index = items.findIndex(predicate);
  if (index === -1) return null;
  items[index] = { ...items[index], ...updates };
  write(collection, items);
  return items[index];
}

function deleteOne(collection, predicate) {
  const items = read(collection);
  const index = items.findIndex(predicate);
  if (index === -1) return false;
  items.splice(index, 1);
  write(collection, items);
  return true;
}

function upsertOne(collection, predicate, doc) {
  const items = read(collection);
  const index = items.findIndex(predicate);
  if (index === -1) {
    items.push(doc);
  } else {
    items[index] = { ...items[index], ...doc };
  }
  write(collection, items);
  return doc;
}

module.exports = {
  read,
  write,
  findOne,
  findById,
  insertOne,
  updateOne,
  deleteOne,
  upsertOne,
};
