<script setup lang="ts">
/* global HTMLElement, PointerEvent */
import { computed, onBeforeUnmount, onMounted, ref } from 'vue'
import { site } from '~/data/site'

const slides = site.segments
const index = ref(0)
const AUTOPLAY_MS = 5000
const SWIPE_MIN_PX = 50

let timer: ReturnType<typeof setInterval> | undefined

function go(n: number) {
  index.value = (n + slides.length) % slides.length
}

function startAutoplay() {
  stopAutoplay()
  timer = setInterval(() => go(index.value + 1), AUTOPLAY_MS)
}

function stopAutoplay() {
  if (timer) clearInterval(timer)
  timer = undefined
}

function prev() {
  go(index.value - 1)
  startAutoplay()
}

function next() {
  go(index.value + 1)
  startAutoplay()
}

// Arrastar (touch e mouse): a faixa acompanha o dedo e troca de slide ao soltar.
const viewport = ref<HTMLElement | null>(null)
const dragX = ref(0)
const dragging = ref(false)
let startX = 0
let startY = 0
let pointerId: number | null = null
let horizontal: boolean | null = null

function onPointerDown(e: PointerEvent) {
  if (e.pointerType === 'mouse' && e.button !== 0) return
  pointerId = e.pointerId
  startX = e.clientX
  startY = e.clientY
  horizontal = null
  dragX.value = 0
  stopAutoplay()
}

function onPointerMove(e: PointerEvent) {
  if (e.pointerId !== pointerId) return
  const dx = e.clientX - startX
  const dy = e.clientY - startY
  if (horizontal === null) {
    if (Math.abs(dx) < 8 && Math.abs(dy) < 8) return
    horizontal = Math.abs(dx) > Math.abs(dy)
    if (!horizontal) {
      endDrag()
      return
    }
    dragging.value = true
    try {
      viewport.value?.setPointerCapture(e.pointerId)
    }
    catch {
      // ponteiro já liberado pelo navegador: segue sem captura
    }
  }
  dragX.value = dx
}

function onPointerUp(e: PointerEvent) {
  if (e.pointerId !== pointerId) return
  if (dragging.value) {
    if (dragX.value <= -SWIPE_MIN_PX) go(index.value + 1)
    else if (dragX.value >= SWIPE_MIN_PX) go(index.value - 1)
  }
  endDrag()
}

function endDrag() {
  pointerId = null
  horizontal = null
  dragging.value = false
  dragX.value = 0
  startAutoplay()
}

const trackStyle = computed(() => ({
  transform: `translateX(calc(${-index.value * 100}% + ${dragX.value}px))`,
}))

onMounted(startAutoplay)
onBeforeUnmount(stopAutoplay)
</script>

<template>
  <section
    id="segmentos"
    class="bg-agenva-navy py-14 text-white md:py-20"
    aria-labelledby="segmentos-title"
  >
    <div class="mx-auto max-w-6xl px-4">
      <h2
        id="segmentos-title"
        class="text-center text-2xl font-extrabold md:text-3xl"
      >
        Para quem é o AGENVA?
      </h2>
      <p class="mx-auto mt-3 max-w-2xl text-center text-white/70">
        Organize seus atendimentos, clientes e horários com uma agenda que acompanha
        a rotina do seu negócio.
      </p>

      <div
        class="relative mt-10 md:px-14"
        role="region"
        aria-roledescription="carrossel"
        aria-label="Segmentos atendidos"
        @mouseenter="stopAutoplay"
        @mouseleave="startAutoplay"
      >
        <div
          ref="viewport"
          class="cursor-grab touch-pan-y select-none overflow-hidden rounded-3xl bg-white/5 active:cursor-grabbing"
          @pointerdown="onPointerDown"
          @pointermove="onPointerMove"
          @pointerup="onPointerUp"
          @pointercancel="endDrag"
        >
          <div
            class="flex"
            :class="dragging ? '' : 'transition-transform duration-500 ease-out motion-reduce:transition-none'"
            :style="trackStyle"
          >
            <div
              v-for="(slide, i) in slides"
              :key="slide.title"
              class="grid w-full shrink-0 items-center gap-8 p-6 md:grid-cols-2 md:p-8"
              role="group"
              aria-roledescription="slide"
              :aria-label="`${i + 1} de ${slides.length}: ${slide.title}`"
              :aria-hidden="i !== index"
            >
              <img
                :src="slide.image"
                :alt="slide.title"
                width="600"
                height="420"
                class="pointer-events-none h-64 w-full rounded-2xl object-cover md:h-80"
                draggable="false"
                decoding="async"
              >
              <div>
                <h3 class="text-xl font-bold md:text-2xl">
                  {{ slide.title }}
                </h3>
                <p class="mt-3 text-white/80">
                  {{ slide.description }}
                </p>
              </div>
            </div>
          </div>
        </div>

        <button
          type="button"
          class="absolute left-2 top-[152px] flex size-10 -translate-y-1/2 items-center justify-center rounded-full bg-agenva-navy/70 text-white transition-colors hover:bg-agenva-blue md:left-0 md:top-1/2 md:size-11 md:bg-white/10"
          aria-label="Segmento anterior"
          @click="prev"
        >
          <svg
            viewBox="0 0 24 24"
            class="size-6"
            fill="none"
            stroke="currentColor"
            stroke-width="2.5"
            stroke-linecap="round"
            stroke-linejoin="round"
            aria-hidden="true"
          >
            <path d="m15 18-6-6 6-6" />
          </svg>
        </button>
        <button
          type="button"
          class="absolute right-2 top-[152px] flex size-10 -translate-y-1/2 items-center justify-center rounded-full bg-agenva-navy/70 text-white transition-colors hover:bg-agenva-blue md:right-0 md:top-1/2 md:size-11 md:bg-white/10"
          aria-label="Próximo segmento"
          @click="next"
        >
          <svg
            viewBox="0 0 24 24"
            class="size-6"
            fill="none"
            stroke="currentColor"
            stroke-width="2.5"
            stroke-linecap="round"
            stroke-linejoin="round"
            aria-hidden="true"
          >
            <path d="m9 18 6-6-6-6" />
          </svg>
        </button>
      </div>
    </div>
  </section>
</template>
