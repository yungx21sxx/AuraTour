import { loadHousingTypes } from '#server/modules/filters';

export default defineEventHandler(async (event) => {
  const cityId = getRouterParam(event, 'cityId');
  return loadHousingTypes(parseInt(<string>cityId));
});
