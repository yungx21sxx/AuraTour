import { defineStore } from 'pinia';

export const useBonusStore = defineStore('listing-bonus', () => {
  const applyBonus = ref(false);

  function setApplyBonus(value: boolean) {
    applyBonus.value = value;
  }

  return {
    applyBonus,
    setApplyBonus,
  };
});
