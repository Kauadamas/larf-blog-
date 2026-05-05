const { ApiError } = require('../middleware/errorHandler');

const validatePostCreate = (data) => {
  const errors = [];

  if (!data.title || data.title.trim().length < 3) {
    errors.push('Título deve ter no mínimo 3 caracteres');
  }

  if (data.title && data.title.length > 200) {
    errors.push('Título não pode exceder 200 caracteres');
  }

  if (!data.content || data.content.trim().length < 10) {
    errors.push('Conteúdo deve ter no mínimo 10 caracteres');
  }

  if (data.excerpt && data.excerpt.length > 500) {
    errors.push('Resumo não pode exceder 500 caracteres');
  }

  if (data.readTime && (!Number.isInteger(data.readTime) || data.readTime < 1)) {
    errors.push('Tempo de leitura deve ser um número inteiro positivo');
  }

  if (data.status && !['draft', 'published'].includes(data.status)) {
    errors.push('Status deve ser "draft" ou "published"');
  }

  if (data.categoryId && !Number.isInteger(data.categoryId)) {
    errors.push('ID da categoria inválido');
  }

  if (errors.length > 0) {
    throw new ApiError(400, `Validação falhou: ${errors.join('; ')}`);
  }

  return {
    title: data.title.trim(),
    excerpt: data.excerpt?.trim() || '',
    content: data.content.trim(),
    coverUrl: data.coverUrl || '',
    categoryId: data.categoryId || null,
    status: data.status || 'draft',
    featured: Boolean(data.featured),
    readTime: data.readTime || 5
  };
};

const validateCategoryCreate = (data) => {
  const errors = [];

  if (!data.name || data.name.trim().length < 2) {
    errors.push('Nome da categoria deve ter no mínimo 2 caracteres');
  }

  if (data.name && data.name.length > 100) {
    errors.push('Nome não pode exceder 100 caracteres');
  }

  if (errors.length > 0) {
    throw new ApiError(400, `Validação falhou: ${errors.join('; ')}`);
  }

  return { name: data.name.trim() };
};

module.exports = { validatePostCreate, validateCategoryCreate };
