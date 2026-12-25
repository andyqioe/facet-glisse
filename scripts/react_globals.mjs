// The Design System page gives React 18 to its previews as global values. This plugin for esbuild uses them.
const GLOBAL_MODULES = {
  react: "module.exports = window.React;",
  "react-dom": "module.exports = window.ReactDOM;",
  "react/jsx-runtime": `
    const { createElement, Fragment } = window.React;
    const jsx = (type, props, key) => createElement(type, key === undefined ? props : { ...props, key });
    module.exports = { Fragment, jsx, jsxs: jsx };`,
};

export const REACT_GLOBALS = {
  name: "react_globals",
  setup(build) {
    const names = Object.keys(GLOBAL_MODULES).join("|");
    build.onResolve({ filter: new RegExp(`^(${names})$`) }, ({ path }) => ({ path, namespace: "globals" }));
    build.onLoad({ filter: /.*/, namespace: "globals" }, ({ path }) => ({ contents: GLOBAL_MODULES[path], loader: "js" }));
  },
};
