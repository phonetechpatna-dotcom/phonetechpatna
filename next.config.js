module.exports = {
  async headers() {
    return ['/api/:path*', '/admin/:path*', '/orders'].map(source => ({
      source,
      headers: [{ key: 'X-Robots-Tag', value: 'noindex, nofollow' }],
    }));
  },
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
