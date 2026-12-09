module.exports = function glimseDevLoader(source) {
  return source.replaceAll('process.env.NODE_ENV', '"development"');
};
