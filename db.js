const fs = require('fs');
const path = require('path');

const dumpPath = path.join(__dirname, 'billing_bd.sql');

function splitTuples(valuesBlock) {
  const tuples = [];
  let current = '';
  let depth = 0;
  let inString = false;
  let prevChar = '';

  for (const char of valuesBlock) {
    if (char === "'" && prevChar !== '\\') {
      inString = !inString;
    }

    if (!inString && char === '(') {
      depth += 1;
    }

    if (depth > 0) {
      current += char;
    }

    if (!inString && char === ')') {
      depth -= 1;

      if (depth === 0) {
        tuples.push(current);
        current = '';
      }
    }

    prevChar = char;
  }

  return tuples;
}

function splitFields(tuple) {
  const content = tuple.slice(1, -1);
  const fields = [];
  let current = '';
  let inString = false;
  let prevChar = '';

  for (const char of content) {
    if (char === "'" && prevChar !== '\\') {
      inString = !inString;
    }

    if (char === ',' && !inString) {
      fields.push(current.trim());
      current = '';
    } else {
      current += char;
    }

    prevChar = char;
  }

  fields.push(current.trim());
  return fields.map(parseValue);
}

function parseValue(raw) {
  if (raw === 'NULL') {
    return null;
  }

  if (raw.startsWith("'") && raw.endsWith("'")) {
    return raw.slice(1, -1).replace(/\\'/g, "'");
  }

  const numericValue = Number(raw);
  return Number.isNaN(numericValue) ? raw : numericValue;
}

function extractRows(tableName) {
  const sql = fs.readFileSync(dumpPath, 'utf8');
  const pattern = new RegExp("INSERT INTO `" + tableName + "` VALUES ([\\s\\S]*?);", 'm');
  const match = sql.match(pattern);

  if (!match) {
    return [];
  }

  return splitTuples(match[1]).map(splitFields);
}

const store = {
  clients: extractRows('clients').map((row) => ({
    id: row[0],
    document_type: row[1],
    document: row[2],
    name: row[3],
    last_name: row[4],
    email: row[5],
    password: row[6]
  })),
  products: extractRows('products').map((row) => ({
    id: row[0],
    product_code: row[1],
    name: row[2],
    price: row[3],
    description: row[4],
    stock: row[5]
  })),
  sales: extractRows('sales').map((row) => ({
    id: row[0],
    date: row[1],
    client_id: row[2],
    sale_value: row[3],
    total: row[4],
    total_products: row[5]
  })),
  salesDetail: extractRows('sales_detail').map((row) => ({
    id: row[0],
    sale_id: row[1],
    product_id: row[2],
    quantity: row[3],
    subtotal: row[4]
  }))
};

function getNextId(collection) {
  return collection.length ? Math.max.apply(null, collection.map((item) => item.id)) + 1 : 1;
}

function findClientByEmail(email) {
  return store.clients.find((client) => client.email === email) || null;
}

function getProducts() {
  return store.products.slice().sort((a, b) => a.name.localeCompare(b.name));
}

function getSalesByClientId(clientId) {
  return store.sales
    .filter((sale) => sale.client_id === clientId)
    .sort((a, b) => b.id - a.id)
    .map((sale) => {
      const client = store.clients.find((item) => item.id === sale.client_id);
      return {
        id: sale.id,
        date: sale.date,
        sale_value: sale.sale_value,
        total: sale.total,
        total_products: sale.total_products,
        name: client ? client.name : '',
        last_name: client ? client.last_name : '',
        email: client ? client.email : ''
      };
    });
}

function createSale(clientId, items) {
  let total = 0;
  let totalProducts = 0;

  const normalizedItems = items.map((item) => {
    const product = store.products.find((entry) => entry.id === Number(item.productId));
    const quantity = Number(item.quantity);

    if (!product) {
      throw new Error('Uno de los productos no existe.');
    }

    if (!quantity || quantity <= 0) {
      throw new Error('La cantidad enviada no es valida.');
    }

    if (product.stock < quantity) {
      throw new Error('Stock insuficiente para ' + product.name + '.');
    }

    const subtotal = Number(product.price) * quantity;
    total += subtotal;
    totalProducts += quantity;

    return {
      product,
      quantity,
      subtotal
    };
  });

  const saleId = getNextId(store.sales);
  const saleDate = new Date().toISOString().slice(0, 10);

  store.sales.push({
    id: saleId,
    date: saleDate,
    client_id: clientId,
    sale_value: total,
    total,
    total_products: totalProducts
  });

  normalizedItems.forEach((item) => {
    store.salesDetail.push({
      id: getNextId(store.salesDetail),
      sale_id: saleId,
      product_id: item.product.id,
      quantity: item.quantity,
      subtotal: item.subtotal
    });

    item.product.stock -= item.quantity;
  });

  return {
    saleId,
    total,
    totalProducts
  };
}

module.exports = {
  findClientByEmail,
  getProducts,
  getSalesByClientId,
  createSale
};
