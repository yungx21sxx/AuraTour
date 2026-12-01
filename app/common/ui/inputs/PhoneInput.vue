<template>
  <UFormField :label="label" :name="name">
    <UInput
      ref="fieldRef"
      :model-value="formatted"
      :name="name"
      :placeholder="placeholder"
      inputmode="tel"
      autocomplete="tel"
      color="neutral"
      class="w-full"
      variant="outline"
      size="md"
      :ui="ui"
      @keydown="onKeydown"
      @beforeinput="onBeforeInput"
      @update:model-value="onUpdate"
    />
  </UFormField>
</template>

<script setup lang="ts">
  import { ref, watch, nextTick, useTemplateRef } from 'vue';
  import type { InputProps } from '@nuxt/ui';

  const props = withDefaults(
    defineProps<{
      modelValue?: string;
      name?: string;
      label?: string;
      ui?: InputProps['ui'];
    }>(),
    {
      modelValue: '',
      label: 'Введите номер телефона',
    },
  );

  const emit = defineEmits<{
    'update:modelValue': [value: string];
  }>();

  const placeholder = '+7 (___) ___-__-__';
  const fieldRef = useTemplateRef<{ inputRef: HTMLInputElement | null }>('fieldRef');
  const formatted = ref(present(props.modelValue).text);

  watch(
    () => props.modelValue,
    (value) => {
      const next = present(value).text;
      if (next !== formatted.value) formatted.value = next;
    },
  );

  function onKeydown(event: KeyboardEvent) {
    if (event.ctrlKey || event.metaKey || event.altKey) return;
    if (event.key === 'Unidentified' || event.key === 'Process') return;

    const input = event.target;
    if (!(input instanceof HTMLInputElement)) return;

    if (event.key === 'Backspace' || event.key === 'Delete') {
      const start = input.selectionStart ?? 0;
      const end = input.selectionEnd ?? 0;
      if (start !== end) return;

      const atSeparator =
        event.key === 'Backspace'
          ? start > 0 && !isDigit(input.value[start - 1])
          : start < input.value.length && !isDigit(input.value[start]);

      if (!atSeparator) return;

      event.preventDefault();
      const digits = subscriberDigits(input.value);
      const index = countBefore(input.value, start) - (event.key === 'Backspace' ? 1 : 0);
      if (index < 0) {
        commit('', input, 0, false);
        return;
      }
      commit(digits.slice(0, index) + digits.slice(index + 1), input, index, true);
      return;
    }

    const allowed = ['Tab', 'ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', 'Home', 'End'];
    if (allowed.includes(event.key)) return;
    if (!/^\d$/.test(event.key)) event.preventDefault();
  }

  function onBeforeInput(event: InputEvent) {
    if (event.inputType !== 'insertText') return;

    const data = event.data ?? '';
    if (!/^\d+$/.test(data)) {
      event.preventDefault();
      return;
    }

    const input = event.target;
    if (!(input instanceof HTMLInputElement)) return;

    const start = input.selectionStart ?? 0;
    const end = input.selectionEnd ?? 0;
    const current = subscriberDigits(input.value).length;
    const selected = subscriberDigits(input.value.slice(start, end)).length;
    if (current - selected + data.length > 10) event.preventDefault();
  }

  function onUpdate(value: string | number) {
    const input = fieldRef.value?.inputRef ?? null;
    const parsed = present(value);
    const caret = input ? countBefore(String(value), input.selectionStart ?? 0) : parsed.digits.length;
    commit(parsed.digits, input, caret, parsed.showPrefix);
  }

  function commit(digits: string, input: HTMLInputElement | null, caretDigits: number, showPrefix: boolean) {
    const next = !digits && !showPrefix ? '' : digits ? mask(digits) : '+7';
    const raw = !digits && !showPrefix ? '' : `+7${digits}`;

    formatted.value = next;
    if (raw !== props.modelValue) emit('update:modelValue', raw);

    nextTick(() => {
      const el = input ?? fieldRef.value?.inputRef;
      if (!el) return;
      if (el.value !== next) el.value = next;
      const pos = caretAt(next, caretDigits);
      el.setSelectionRange(pos, pos);
    });
  }

  function present(value: string | number | null | undefined) {
    const raw = String(value ?? '');
    const only = raw.replace(/\D/g, '');
    if (!only) return { digits: '', showPrefix: false, text: '' };

    let body = only;
    if (body[0] === '8') body = `7${body.slice(1)}`;
    const showPrefix = body[0] === '7' || raw.includes('+');
    if (body[0] === '7') body = body.slice(1);
    const digits = body.slice(0, 10);

    return {
      digits,
      showPrefix,
      text: digits ? mask(digits) : showPrefix ? '+7' : '',
    };
  }

  function mask(digits: string) {
    let text = `+7 (${digits.slice(0, 3)}`;
    if (digits.length <= 3) return text;
    text += `) ${digits.slice(3, 6)}`;
    if (digits.length <= 6) return text;
    text += `-${digits.slice(6, 8)}`;
    if (digits.length <= 8) return text;
    return `${text}-${digits.slice(8, 10)}`;
  }

  function subscriberDigits(value: string) {
    return present(value).digits;
  }

  function countBefore(value: string, position: number) {
    return subscriberDigits(value.slice(0, position)).length;
  }

  function caretAt(text: string, digitCount: number) {
    if (!text || digitCount <= 0) return text.length;
    const open = text.indexOf('(');
    let seen = 0;
    for (let index = Math.max(open, 0); index < text.length; index += 1) {
      if (!isDigit(text[index])) continue;
      seen += 1;
      if (seen === digitCount) {
        const rest = text.slice(index + 1);
        return /\d/.test(rest) ? index + 1 : text.length;
      }
    }
    return text.length;
  }

  function isDigit(char: string | undefined) {
    return /\d/.test(char ?? '');
  }
</script>
