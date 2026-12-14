<script setup lang="ts">
import { Eye, EyeOff, Gift, LogIn, Snowflake, Sparkles, TreePine } from "@lucide/vue";
import type { SantaMood } from "~/components/SantaClaus.vue";

definePageMeta({ layout: false });
useHead({ title: "Iniciar sesión" });

const username = ref("");
const password = ref("");
const showPassword = ref(false);
const error = ref("");
const loading = ref(false);

const activeField = ref<"username" | "password" | null>(null);
const isTypingUsername = ref(false);
const hasErrorMood = ref(false);
const loginSuccess = ref(false);
const hasGreeted = ref(false);

let greetingTimer: ReturnType<typeof setTimeout> | undefined;

onMounted(() => {
  greetingTimer = setTimeout(() => {
    hasGreeted.value = true;
  }, 3200);
});

onUnmounted(() => {
  if (greetingTimer) clearTimeout(greetingTimer);
});

const santaMood = computed<SantaMood>(() => {
  if (loginSuccess.value) return "celebrate";
  if (hasErrorMood.value) return "error";
  if (activeField.value === "password") {
    return showPassword.value ? "peeking" : "cover-eyes";
  }
  if (activeField.value === "username") {
    return isTypingUsername.value ? "typing-username" : "curious";
  }
  return hasGreeted.value ? "idle" : "greeting";
});

const santaBubble = computed(() => {
  switch (santaMood.value) {
    case "greeting":
      return "¡Ho, ho, ho! ¡Bienvenido!";
    case "curious":
      return "¿Cuál es tu usuario?";
    case "typing-username":
      return "¡Qué buen nombre!";
    case "cover-eyes":
      return "¡No miro tu clave!";
    case "peeking":
      return "Solo un ojito… 👀";
    case "error":
      return "Mmm, revisa tus datos";
    case "celebrate":
      return "¡Nos vemos en el sorteo!";
    default:
      return "";
  }
});

function onUsernameFocus() {
  activeField.value = "username";
  hasErrorMood.value = false;
  isTypingUsername.value = false;
}

function onUsernameInput() {
  hasErrorMood.value = false;
  activeField.value = "username";
  isTypingUsername.value = username.value.length > 0;
}

function onUsernameBlur() {
  if (activeField.value === "username") {
    activeField.value = null;
    isTypingUsername.value = false;
  }
}

function onPasswordFocus() {
  activeField.value = "password";
  hasErrorMood.value = false;
}

function onPasswordInput() {
  hasErrorMood.value = false;
  activeField.value = "password";
}

function onPasswordBlur() {
  if (activeField.value === "password") {
    activeField.value = null;
  }
}

function togglePasswordVisibility() {
  showPassword.value = !showPassword.value;
  hasErrorMood.value = false;
  activeField.value = "password";
}

// Copos de nieve determinísticos para evitar problemas de hidratación en SSR
const snowflakes = Array.from({ length: 28 }, (_, i) => ({
  id: i,
  left: `${(i * 37) % 100}%`,
  size: `${10 + (i % 4) * 5}px`,
  duration: `${7 + (i % 6) * 2.2}s`,
  delay: `${-(i % 7) * 1.4}s`,
  opacity: 0.35 + (i % 5) * 0.13,
  char: ["❄", "❅", "❆", "•"][i % 4],
}));

const fairyLights = [
  "bg-red-500 shadow-red-500/80",
  "bg-amber-400 shadow-amber-400/80",
  "bg-emerald-400 shadow-emerald-400/80",
  "bg-sky-400 shadow-sky-400/80",
  "bg-red-500 shadow-red-500/80",
  "bg-amber-400 shadow-amber-400/80",
  "bg-emerald-400 shadow-emerald-400/80",
  "bg-rose-400 shadow-rose-400/80",
  "bg-amber-400 shadow-amber-400/80",
];

async function onSubmit() {
  error.value = "";
  hasErrorMood.value = false;
  loading.value = true;
  try {
    await login(username.value, password.value);
    loginSuccess.value = true;
    await new Promise((resolve) => setTimeout(resolve, 900));
    await navigateTo("/");
  } catch (e: any) {
    hasErrorMood.value = true;
    error.value =
      e?.data?.statusMessage || e?.statusMessage || "No se pudo iniciar sesión";
  } finally {
    loading.value = false;
  }
}
</script>

<template>
  <div
    class="relative flex min-h-dvh w-full items-center justify-center overflow-x-hidden bg-gradient-to-b from-[#061816] via-[#0c2722] to-[#1d0b10] px-4 pb-[max(3rem,env(safe-area-inset-bottom))] pt-[max(3rem,env(safe-area-inset-top))]"
  >
    <!-- Resplandores ambientales navideños -->
    <div
      aria-hidden="true"
      class="pointer-events-none absolute -top-28 left-1/4 h-80 w-80 rounded-full bg-red-600/20 blur-3xl animate-pulse-slow"
    />
    <div
      aria-hidden="true"
      class="pointer-events-none absolute -bottom-28 right-1/4 h-96 w-96 rounded-full bg-emerald-500/15 blur-3xl animate-pulse-slow"
    />
    <div
      aria-hidden="true"
      class="pointer-events-none absolute top-1/3 right-10 h-64 w-64 rounded-full bg-amber-400/10 blur-3xl"
    />

    <!-- Nieve cayendo -->
    <div
      aria-hidden="true"
      class="pointer-events-none fixed inset-0 overflow-hidden"
    >
      <span
        v-for="flake in snowflakes"
        :key="flake.id"
        class="snowflake select-none text-white"
        :style="{
          left: flake.left,
          fontSize: flake.size,
          animationDuration: flake.duration,
          animationDelay: flake.delay,
          opacity: flake.opacity,
        }"
      >
        {{ flake.char }}
      </span>
    </div>

    <!-- Contenedor principal (Santa al lado del login en desktop) -->
    <div
      class="relative z-10 mx-auto flex w-full max-w-4xl flex-col items-center justify-center gap-4 md:flex-row md:items-center md:gap-8 lg:gap-12"
    >
      <div class="shrink-0 pt-6 md:pt-0">
        <SantaClaus
          :mood="santaMood"
          :bubble="santaBubble"
          class="h-40 w-40 sm:h-44 sm:w-44 md:h-72 md:w-72 lg:h-80 lg:w-80"
        />
      </div>

      <section class="card-entrance w-full max-w-md">
      <!-- Guirnalda de luces superiores -->
      <div
        aria-hidden="true"
        class="mx-6 -mb-2 flex items-center justify-between px-2"
      >
        <span
          v-for="(lightClass, idx) in fairyLights"
          :key="idx"
          class="twinkle-light h-2.5 w-2.5 rounded-full shadow-[0_0_10px_2px]"
          :class="lightClass"
          :style="{ animationDelay: `${idx * 0.25}s` }"
        />
      </div>

      <!-- Tarjeta navideña -->
      <div
        class="relative overflow-hidden rounded-3xl border border-amber-200/30 bg-white/95 p-6 shadow-[0_24px_60px_-15px_rgba(0,0,0,0.65)] backdrop-blur-md sm:p-8"
      >
        <!-- Franja superior tipo bastón de caramelo -->
        <div
          aria-hidden="true"
          class="candy-stripe absolute inset-x-0 top-0 h-1.5"
        />

        <!-- Adornos sutiles de esquina -->
        <Snowflake
          aria-hidden="true"
          class="spin-slow pointer-events-none absolute -right-4 -top-4 size-20 text-emerald-900/[0.05]"
        />
        <TreePine
          aria-hidden="true"
          class="pointer-events-none absolute -bottom-3 -left-3 size-20 text-red-900/[0.05]"
        />

        <!-- Cabecera -->
        <div class="flex flex-col items-center text-center">
          <div
            class="float-gift relative mb-3 flex h-14 w-14 items-center justify-center rounded-2xl bg-gradient-to-br from-red-600 to-red-800 text-amber-200 shadow-lg shadow-red-900/30 ring-4 ring-amber-400/30"
          >
            <Gift class="size-7" aria-hidden="true" />
            <Sparkles
              class="absolute -right-1.5 -top-1.5 size-4 text-amber-400 animate-pulse"
              aria-hidden="true"
            />
          </div>

          <span
            class="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-3 py-0.5 text-[11px] font-semibold uppercase tracking-wider text-emerald-800 ring-1 ring-emerald-600/20"
          >
            Edición Navidad
          </span>

          <h1
            class="mt-2 text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl"
          >
            Amigo <span class="text-red-700">Secreto</span>
          </h1>
          <p class="mt-1 text-sm text-slate-600">
            Inicia sesión con tu usuario personal para descubrir tu sorteo.
          </p>
        </div>

        <!-- Formulario -->
        <form class="mt-6 space-y-4" @submit.prevent="onSubmit">
          <AppField
            v-model="username"
            label="Usuario"
            name="username"
            autocomplete="username"
            placeholder="tu usuario"
            required
            @focus="onUsernameFocus"
            @input="onUsernameInput"
            @blur="onUsernameBlur"
          />

          <AppField
            v-model="password"
            label="Contraseña"
            name="password"
            :type="showPassword ? 'text' : 'password'"
            autocomplete="current-password"
            placeholder="••••••••"
            required
            @focus="onPasswordFocus"
            @input="onPasswordInput"
            @blur="onPasswordBlur"
          >
            <template #suffix>
              <button
                type="button"
                class="inline-flex h-7 w-7 items-center justify-center rounded-lg text-slate-500 transition hover:bg-slate-100 hover:text-slate-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500"
                :aria-label="showPassword ? 'Ocultar contraseña' : 'Ver contraseña'"
                :aria-pressed="showPassword"
                @mousedown.prevent
                @click="togglePasswordVisibility"
              >
                <EyeOff v-if="showPassword" class="size-4" aria-hidden="true" />
                <Eye v-else class="size-4" aria-hidden="true" />
              </button>
            </template>
          </AppField>

          <AppAlert v-if="error" variant="error">{{ error }}</AppAlert>

          <AppButton
            type="submit"
            variant="festive"
            :loading="loading"
            block
          >
            <LogIn v-if="!loading" class="size-4" aria-hidden="true" />
            {{ loading ? "Abriendo trineo…" : "Entrar al sorteo" }}
          </AppButton>
        </form>

        <!-- Descarga de la PWA (Android). Aparece cuando el navegador ofrece el
             prompt nativo o muestra los pasos manuales si aún no está listo. -->
        <InstallAppButton />
      </div>

      <!-- Nota al pie -->
      <p class="mt-5 text-center text-xs leading-relaxed text-emerald-100/75">
        Participantes: usan su usuario personal y la contraseña compartida de su
        familia. La recuperación de contraseña la gestiona un administrador.
      </p>
      </section>
    </div>
  </div>
</template>

<style scoped>
/* Entrada suave de la tarjeta */
.card-entrance {
  animation: fadeSlideUp 0.7s cubic-bezier(0.16, 1, 0.3, 1) both;
}

@keyframes fadeSlideUp {
  from {
    opacity: 0;
    transform: translateY(18px) scale(0.98);
  }
  to {
    opacity: 1;
    transform: translateY(0) scale(1);
  }
}

@media (prefers-reduced-motion: reduce) {
  .card-entrance {
    animation: none !important;
  }
}
</style>
