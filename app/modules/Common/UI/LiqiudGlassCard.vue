<script setup>

</script>

<template>
  <div class="card">
    <slot></slot>
  </div>

  <svg style="display:none;">
    <filter id="displacementFilter">
      <feTurbulence type="turbulence"
                    baseFrequency="0.01"
                    numOctaves="0"
                    result="turbulence" />

      <feDisplacementMap in="SourceGraphic"
                         in2="turbulence"
                         scale="120" xChannelSelector="R" yChannelSelector="G" />
    </filter>
  </svg>
</template>

<style scoped lang="scss">
.card {
  width: 100%;
  background: rgba(0,0,0,.1);
  overflow: hidden;
  transition: opacity 0.26s ease-out;
  border-radius: 28px;

  filter: drop-shadow(-8px -10px 46px #0000005f);
  -webkit-backdrop-filter: blur(3px);
  backdrop-filter: blur(3px);
}


.card::before {
    // backdrop-filter: url(#displacementFilter);
  content: '';
  position: absolute;
  top: 0;
  left: 0;
  inset: 0;
  z-index: 0;
  overflow: hidden;
  border-radius: 22px;
  -webkit-box-shadow: inset 2px 2px 0px -2px rgba(255, 255, 255, 0.7),
  inset 0 0 3px 1px rgba(255, 255, 255, 0.7);
  box-shadow: inset 6px 6px 0px -6px rgba(255, 255, 255, 0.7),
  inset 0 0 8px 1px rgba(255, 255, 255, 0.7);
}
</style>