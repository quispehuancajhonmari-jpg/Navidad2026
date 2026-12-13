<script setup lang="ts">
export type SantaMood =
  | 'greeting'
  | 'idle'
  | 'curious'
  | 'typing-username'
  | 'cover-eyes'
  | 'peeking'
  | 'error'
  | 'celebrate'

const props = withDefaults(
  defineProps<{
    mood?: SantaMood
    bubble?: string
  }>(),
  {
    mood: 'greeting',
    bubble: '',
  },
)

const isClosedHappyEyes = computed(
  () => props.mood === 'typing-username' || props.mood === 'celebrate',
)

const pupilOffset = computed(() => {
  if (props.mood === 'curious' || props.mood === 'peeking') {
    return { x: 2.5, y: 0.4 }
  }
  return { x: 0, y: 0 }
})
</script>

<template>
  <div
    class="santa-root relative select-none"
    :class="`mood-${props.mood}`"
    aria-hidden="true"
  >
    <!-- Globo de diálogo opcional -->
    <Transition
      enter-active-class="transition duration-200 ease-out"
      enter-from-class="opacity-0 translate-y-1 scale-95"
      enter-to-class="opacity-100 translate-y-0 scale-100"
      leave-active-class="transition duration-150 ease-in"
      leave-from-class="opacity-100 scale-100"
      leave-to-class="opacity-0 scale-95"
    >
      <div
        v-if="props.bubble"
        class="pointer-events-none absolute -top-3 left-1/2 z-20 -translate-x-1/2 -translate-y-full whitespace-nowrap rounded-2xl border border-amber-200/80 bg-white/95 px-3 py-1.5 text-xs font-semibold text-slate-800 shadow-md backdrop-blur-sm"
      >
        {{ props.bubble }}
        <span
          class="absolute -bottom-1.5 left-1/2 h-3 w-3 -translate-x-1/2 rotate-45 border-b border-r border-amber-200/80 bg-white/95"
        />
      </div>
    </Transition>
    <svg
      viewBox="0 0 240 260"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      class="h-full w-full overflow-visible drop-shadow-[0_18px_28px_rgba(0,0,0,0.45)]"
    >
      <defs>
        <linearGradient id="santaCoatGrad" x1="120" y1="145" x2="120" y2="242" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stop-color="#dc2626" />
          <stop offset="100%" stop-color="#991b1b" />
        </linearGradient>
        <linearGradient id="santaHatGrad" x1="100" y1="22" x2="150" y2="80" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stop-color="#ef4444" />
          <stop offset="100%" stop-color="#b91c1c" />
        </linearGradient>
        <linearGradient id="santaSkinGrad" x1="120" y1="68" x2="120" y2="140" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stop-color="#fde0c8" />
          <stop offset="100%" stop-color="#f7c49f" />
        </linearGradient>
      </defs>

      <!-- Sombra en el suelo -->
      <ellipse cx="120" cy="245" rx="64" ry="9" fill="#000000" fill-opacity="0.28" class="santa-shadow" />

      <!-- Destellos de celebración -->
      <g class="santa-sparkles">
        <path d="M38 64 L42 74 L52 78 L42 82 L38 92 L34 82 L24 78 L34 74 Z" fill="#fbbf24" />
        <path d="M204 54 L207 62 L215 65 L207 68 L204 76 L201 68 L193 65 L201 62 Z" fill="#fde047" />
        <circle cx="52" cy="126" r="4" fill="#34d399" />
        <circle cx="192" cy="118" r="4.5" fill="#f87171" />
        <circle cx="184" cy="36" r="3" fill="#fbbf24" />
        <circle cx="60" cy="40" r="3" fill="#fde047" />
      </g>

      <!-- Cuerpo completo (se anima en salto/respiración) -->
      <g class="santa-body">
        <!-- Abrigo rojo -->
        <path
          d="M84 152 C74 176 70 210 74 236 C74 240 80 242 86 242 L154 242 C160 242 166 240 166 236 C170 210 166 176 156 152 Z"
          fill="url(#santaCoatGrad)"
        />

        <!-- Franja central blanca -->
        <rect x="112" y="158" width="16" height="82" rx="6" fill="#f8fafc" />

        <!-- Cinturón negro y hebilla dorada -->
        <path d="M73 197 Q120 203 167 197 L168 209 Q120 215 72 209 Z" fill="#1e293b" />
        <rect x="107" y="194" width="26" height="19" rx="4" fill="#fbbf24" stroke="#b45309" stroke-width="2" />
        <rect x="113" y="199" width="14" height="9" rx="2" fill="#1e293b" />

        <!-- Borde inferior blanco del abrigo -->
        <rect x="70" y="230" width="100" height="14" rx="7" fill="#f8fafc" />

        <!-- Cabeza -->
        <g class="santa-head">
          <!-- Orejas -->
          <circle cx="75" cy="105" r="9" fill="#f7c49f" />
          <circle cx="165" cy="105" r="9" fill="#f7c49f" />

          <!-- Rostro -->
          <ellipse cx="120" cy="102" rx="42" ry="37" fill="url(#santaSkinGrad)" />

          <!-- Mejillas sonrosadas -->
          <ellipse cx="90" cy="112" rx="8.5" ry="5.5" fill="#fb7185" fill-opacity="0.45" class="santa-cheeks" />
          <ellipse cx="150" cy="112" rx="8.5" ry="5.5" fill="#fb7185" fill-opacity="0.45" class="santa-cheeks" />

          <!-- Barba esponjosa -->
          <path
            d="M76 108 C72 128 80 148 92 160 C100 169 110 176 120 176 C130 176 140 169 148 160 C160 148 168 128 164 108 C158 117 148 120 138 118 C130 116 124 114 120 114 C116 114 110 116 102 118 C92 120 82 117 76 108 Z"
            fill="#ffffff"
          />
          <circle cx="88" cy="134" r="14" fill="#ffffff" />
          <circle cx="152" cy="134" r="14" fill="#ffffff" />
          <circle cx="104" cy="152" r="15" fill="#ffffff" />
          <circle cx="136" cy="152" r="15" fill="#ffffff" />
          <circle cx="120" cy="158" r="17" fill="#ffffff" />

          <!-- Ojos -->
          <g v-if="isClosedHappyEyes" class="santa-eyes-closed">
            <path
              d="M96 100 Q104 91 112 100"
              stroke="#1e293b"
              stroke-width="3.4"
              stroke-linecap="round"
              fill="none"
            />
            <path
              d="M128 100 Q136 91 144 100"
              stroke="#1e293b"
              stroke-width="3.4"
              stroke-linecap="round"
              fill="none"
            />
          </g>
          <g v-else class="santa-eyes-open">
            <!-- Ojo izquierdo -->
            <ellipse cx="104" cy="99" rx="6.5" ry="7.2" fill="#ffffff" />
            <circle
              :cx="104 + pupilOffset.x"
              :cy="99 + pupilOffset.y"
              r="3.8"
              fill="#0f172a"
              class="santa-pupil"
            />
            <circle
              :cx="105.5 + pupilOffset.x"
              :cy="97.2 + pupilOffset.y"
              r="1.3"
              fill="#ffffff"
            />

            <!-- Ojo derecho -->
            <ellipse cx="136" cy="99" rx="6.5" ry="7.2" fill="#ffffff" />
            <circle
              :cx="136 + pupilOffset.x"
              :cy="99 + pupilOffset.y"
              r="3.8"
              fill="#0f172a"
              class="santa-pupil"
            />
            <circle
              :cx="137.5 + pupilOffset.x"
              :cy="97.2 + pupilOffset.y"
              r="1.3"
              fill="#ffffff"
            />
          </g>

          <!-- Cejas expresivas -->
          <path
            d="M95 87 Q104 83 112 87"
            stroke="#ffffff"
            stroke-width="4.2"
            stroke-linecap="round"
            class="santa-brow-left"
          />
          <path
            d="M128 87 Q136 83 145 87"
            stroke="#ffffff"
            stroke-width="4.2"
            stroke-linecap="round"
            class="santa-brow-right"
          />

          <!-- Boca (cambia según el estado) -->
          <g class="santa-mouth">
            <!-- Error: deja de sonreír (ceño / boca triste) -->
            <path
              v-if="props.mood === 'error'"
              d="M110 132 Q120 124 130 132"
              stroke="#7f1d1d"
              stroke-width="3.2"
              stroke-linecap="round"
              fill="none"
            />
            <!-- Curioso: boca pequeña atenta -->
            <ellipse
              v-else-if="props.mood === 'curious'"
              cx="120"
              cy="128"
              rx="4.2"
              ry="3.5"
              fill="#991b1b"
            />
            <!-- Espiando: media sonrisa pícara -->
            <path
              v-else-if="props.mood === 'peeking'"
              d="M111 127 Q122 132 131 123"
              stroke="#7f1d1d"
              stroke-width="3"
              stroke-linecap="round"
              fill="none"
            />
            <!-- Festejo o escribiendo usuario: sonrisa amplia -->
            <path
              v-else-if="props.mood === 'celebrate' || props.mood === 'typing-username'"
              d="M107 123 Q120 138 133 123 Z"
              fill="#7f1d1d"
              stroke="#7f1d1d"
              stroke-width="2"
              stroke-linejoin="round"
            />
            <!-- Saludo / reposo / cubriendo ojos: sonrisa cálida -->
            <path
              v-else
              d="M110 124 Q120 133 130 124"
              stroke="#7f1d1d"
              stroke-width="3"
              stroke-linecap="round"
              fill="none"
            />
          </g>

          <!-- Bigote -->
          <path
            d="M120 112 C113 112 104 118 95 117 C90 116 88 122 94 124 C104 126 114 122 120 118 C126 122 136 126 146 124 C152 122 150 116 145 117 C136 118 127 112 120 112 Z"
            fill="#f8fafc"
            stroke="#e2e8f0"
            stroke-width="0.8"
          />

          <!-- Nariz -->
          <ellipse cx="120" cy="108" rx="7.2" ry="5.6" fill="#f4847a" />
          <circle cx="118" cy="106" r="1.8" fill="#fecaca" fill-opacity="0.7" />

          <!-- Gorro de Santa -->
          <g class="santa-hat">
            <path
              d="M78 74 C82 38 106 20 136 26 C158 30 168 46 172 60 C158 55 148 56 140 66 Z"
              fill="url(#santaHatGrad)"
            />
            <!-- Pompón -->
            <circle cx="174" cy="61" r="10" fill="#ffffff" />
            <!-- Borde blanco del gorro -->
            <rect x="74" y="64" width="92" height="17" rx="8.5" fill="#ffffff" />
          </g>
        </g>

        <!-- Brazos y manos (delante del rostro para poder cubrir los ojos) -->
        <g class="santa-arm-left">
          <path
            d="M84 160 C72 174 66 190 66 204"
            stroke="#b91c1c"
            stroke-width="19"
            stroke-linecap="round"
          />
          <!-- Puño blanco -->
          <circle cx="67" cy="199" r="9.5" fill="#f8fafc" />
          <!-- Guante -->
          <ellipse cx="66" cy="210" rx="11" ry="10" fill="#1e293b" />
          <circle cx="74" cy="207" r="4.2" fill="#1e293b" />
        </g>

        <g class="santa-arm-right">
          <path
            d="M156 160 C168 174 174 190 174 204"
            stroke="#b91c1c"
            stroke-width="19"
            stroke-linecap="round"
          />
          <!-- Puño blanco -->
          <circle cx="173" cy="199" r="9.5" fill="#f8fafc" />
          <!-- Guante -->
          <ellipse cx="174" cy="210" rx="11" ry="10" fill="#1e293b" />
          <circle cx="166" cy="207" r="4.2" fill="#1e293b" />
        </g>
      </g>
    </svg>
  </div>
</template>

<style scoped>
.santa-body {
  transform-origin: 120px 240px;
  transition: transform 0.35s cubic-bezier(0.34, 1.56, 0.64, 1);
}

.santa-head {
  transform-origin: 120px 115px;
  transition: transform 0.35s cubic-bezier(0.34, 1.56, 0.64, 1);
}

.santa-arm-left {
  transform-origin: 82px 162px;
  transition: transform 0.38s cubic-bezier(0.34, 1.56, 0.64, 1);
}

.santa-arm-right {
  transform-origin: 158px 162px;
  transition: transform 0.38s cubic-bezier(0.34, 1.56, 0.64, 1);
}

.santa-brow-left,
.santa-brow-right {
  transform-box: fill-box;
  transform-origin: center;
  transition: transform 0.25s ease;
}

.santa-pupil {
  transition: cx 0.22s ease, cy 0.22s ease;
}

.santa-sparkles {
  opacity: 0;
  transform: scale(0.7);
  transform-origin: 120px 90px;
  transition: opacity 0.3s ease, transform 0.35s cubic-bezier(0.34, 1.56, 0.64, 1);
}

/* 1. Saludo inicial al entrar */
.mood-greeting .santa-body {
  animation: santaBreathe 2.8s ease-in-out infinite;
}
.mood-greeting .santa-head {
  transform: rotate(-3deg);
}
.mood-greeting .santa-arm-right {
  animation: santaWave 0.7s ease-in-out infinite alternate;
}

/* 2. Reposo amigable */
.mood-idle .santa-body {
  animation: santaBreathe 3.4s ease-in-out infinite;
}

/* 3. Focus en usuario: observa con curiosidad */
.mood-curious .santa-head {
  transform: translateX(4px) rotate(5deg);
}
.mood-curious .santa-brow-right {
  transform: translateY(-3.5px) rotate(-6deg);
}
.mood-curious .santa-brow-left {
  transform: translateY(-1px);
}

/* 4. Escribiendo usuario: cierra los ojos y sonríe */
.mood-typing-username .santa-head {
  animation: santaHappyNod 1.6s ease-in-out infinite;
}
.mood-typing-username .santa-cheeks {
  fill-opacity: 0.72;
}

/* 5. Contraseña oculta: se cubre ambos ojos con las manos */
.mood-cover-eyes .santa-arm-left {
  transform: translate(24px, -15px) rotate(160deg);
}
.mood-cover-eyes .santa-arm-right {
  transform: translate(-24px, -15px) rotate(-160deg);
}
.mood-cover-eyes .santa-head {
  transform: translateY(2px);
}

/* 6. Click en el ojo para ver contraseña: baja una mano y espía con un ojo */
.mood-peeking .santa-arm-left {
  transform: translate(24px, -15px) rotate(160deg);
}
.mood-peeking .santa-arm-right {
  transform: translate(-22px, 14px) rotate(-146deg);
}
.mood-peeking .santa-head {
  transform: translateX(3px) rotate(3deg);
}
.mood-peeking .santa-brow-right {
  transform: translateY(-2.5px) rotate(-5deg);
}

/* 7. Error de login: niega con la cabeza y deja de sonreír */
.mood-error .santa-head {
  animation: santaShake 0.55s ease-in-out 2;
}
.mood-error .santa-brow-left {
  transform: translateY(2px) rotate(14deg);
}
.mood-error .santa-brow-right {
  transform: translateY(2px) rotate(-14deg);
}

/* 8. Login exitoso: festeja */
.mood-celebrate .santa-body {
  animation: santaCelebrateBounce 0.55s ease-in-out infinite alternate;
}
.mood-celebrate .santa-arm-left {
  transform: rotate(128deg);
}
.mood-celebrate .santa-arm-right {
  transform: rotate(-128deg);
}
.mood-celebrate .santa-sparkles {
  opacity: 1;
  transform: scale(1);
  animation: santaSparklePulse 0.8s ease-in-out infinite alternate;
}

@keyframes santaBreathe {
  0%,
  100% {
    transform: translateY(0) scaleY(1);
  }
  50% {
    transform: translateY(-2px) scaleY(1.012);
  }
}

@keyframes santaWave {
  from {
    transform: rotate(-110deg);
  }
  to {
    transform: rotate(-132deg);
  }
}

@keyframes santaHappyNod {
  0%,
  100% {
    transform: rotate(-2deg) translateY(0);
  }
  50% {
    transform: rotate(2deg) translateY(-2px);
  }
}

@keyframes santaShake {
  0%,
  100% {
    transform: translateX(0) rotate(0deg);
  }
  20% {
    transform: translateX(-7px) rotate(-6deg);
  }
  40% {
    transform: translateX(7px) rotate(6deg);
  }
  60% {
    transform: translateX(-5px) rotate(-4deg);
  }
  80% {
    transform: translateX(5px) rotate(4deg);
  }
}

@keyframes santaCelebrateBounce {
  from {
    transform: translateY(0) scale(1);
  }
  to {
    transform: translateY(-9px) scale(1.02);
  }
}

@keyframes santaSparklePulse {
  from {
    transform: scale(0.95) rotate(-3deg);
  }
  to {
    transform: scale(1.06) rotate(3deg);
  }
}

@media (prefers-reduced-motion: reduce) {
  .santa-body,
  .santa-head,
  .santa-arm-left,
  .santa-arm-right,
  .santa-sparkles {
    animation: none !important;
    transition: none !important;
  }
}
</style>
