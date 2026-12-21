module.exports = {
  async rewrites() {
    // Keep the homepage static and serve product metadata at existing share URLs.
    return {
      beforeFiles: [{
        source: '/',
        has: [{ type: 'query', key: 'product', value: '.+' }],
        destination: '/product-view',
      }],
    };
  },
};
