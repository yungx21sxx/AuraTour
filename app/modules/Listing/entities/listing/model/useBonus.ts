import { storeToRefs } from 'pinia';

import { useBonusStore } from '~/modules/Listing/entities/listing/model/useBonusStore';

export default function useBonus() {
  const bonusStore = useBonusStore();

  return {
    ...storeToRefs(bonusStore),
    setApplyBonus: bonusStore.setApplyBonus,
  };
}
