const slugify = require('slugify');

/**
 * Cria um slug único para um post
 */
const makeUniqueSlug = (db, title) => {
  const base = slugify(title || 'post', { 
    lower: true, 
    strict: true, 
    locale: 'pt' 
  }) || 'post';
  
  let slug = base;
  let i = 1;
  
  while (db.prepare('SELECT id FROM posts WHERE slug = ?').get(slug)) {
    slug = `${base}-${i++}`;
  }
  
  return slug;
};

module.exports = { makeUniqueSlug };
