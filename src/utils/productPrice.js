function num(v) {
  const n = Number(v);
  return Number.isFinite(n) ? n : null;
}

function resolvePrices(body) {
  const costPrice = num(body.costPrice ?? body.cost);
  const wholesalePrice = num(body.wholesalePrice ?? body.wholesale);
  const retailPrice = num(body.retailPrice ?? body.retail ?? body.price);

  if (costPrice == null || wholesalePrice == null || retailPrice == null) {
    return { error: 'Kelish, optom va bir dona narxlari kerak' };
  }

  return { costPrice, wholesalePrice, retailPrice };
}

function legacyPrices(doc) {
  if (doc.retailPrice != null && doc.wholesalePrice != null && doc.costPrice != null) {
    return doc;
  }
  const fallback = num(doc.price) ?? num(doc.retailPrice) ?? 0;
  return {
    ...doc,
    costPrice: doc.costPrice ?? fallback,
    wholesalePrice: doc.wholesalePrice ?? fallback,
    retailPrice: doc.retailPrice ?? fallback,
  };
}

function displayPrice(doc, customerType) {
  const p = legacyPrices(doc);
  if (customerType === 'wholesale') return p.wholesalePrice;
  return p.retailPrice;
}

function withDisplayPrice(product, customerType) {
  const doc = product.toObject ? product.toObject() : { ...product };
  const normalized = legacyPrices(doc);
  normalized.price = displayPrice(normalized, customerType);
  return normalized;
}

module.exports = { resolvePrices, withDisplayPrice, legacyPrices, displayPrice };
