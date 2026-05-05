/**
 * Funções de formatação de dados
 */

const formatPost = (post) => ({
  id: post.id,
  title: post.title,
  slug: post.slug,
  excerpt: post.excerpt,
  content: post.content,
  coverUrl: post.cover_url,
  categoryId: post.category_id,
  categoryName: post.category_name,
  categorySlug: post.category_slug,
  status: post.status,
  featured: post.featured === 1,
  readTime: post.read_time,
  authorName: post.author_name,
  createdAt: post.created_at,
  updatedAt: post.updated_at
});

const formatCategory = (category) => ({
  id: category.id,
  name: category.name,
  slug: category.slug,
  postCount: category.post_count || 0
});

const formatUser = (user) => ({
  id: user.id,
  name: user.name,
  email: user.email,
  role: user.role,
  createdAt: user.created_at
});

module.exports = { formatPost, formatCategory, formatUser };
