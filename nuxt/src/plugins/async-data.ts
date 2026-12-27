export let asyncData = {};

export default (ctx) => {
  console.log("ctx", ctx, window ? window.$nuxt : null);
  const data = ctx.nuxtState ? ctx.nuxtState.data : [];
  asyncData = data.length ? data[0].async : {};
};