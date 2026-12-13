<script setup lang="ts">
import {
  Gift,
  LogOut,
  ShieldCheck,
  Snowflake,
  TreePine,
  UserRound,
  ShieldAlert,
} from "@lucide/vue";

const route = useRoute();
const user = useAuthUser();
const isAdmin = computed(() => user.value?.accountType === "admin");
const isAdminRoute = computed(() => route.path.startsWith("/admin"));

// Copos de nieve sutiles y determinísticos para no distraer del contenido principal
const snowflakes = Array.from({ length: 18 }, (_, i) => ({
  id: i,
  left: `${(i * 43 + 7) % 100}%`,
  size: `${4 + (i % 3) * 3}px`,
  duration: `${11 + (i % 5) * 2.6}s`,
  delay: `${-(i % 6) * 2}s`,
  opacity: 0.14 + (i % 4) * 0.05,
}));

const fairyLights = [
  "bg-red-500 shadow-red-500/70",
  "bg-amber-400 shadow-amber-400/70",
  "bg-emerald-400 shadow-emerald-400/70",
  "bg-sky-400 shadow-sky-400/70",
  "bg-rose-400 shadow-rose-400/70",
  "bg-amber-400 shadow-amber-400/70",
  "bg-emerald-400 shadow-emerald-400/70",
  "bg-red-500 shadow-red-500/70",
];
</script>

<template>
  <div
    class="relative flex min-h-dvh flex-col overflow-x-hidden bg-gradient-to-b from-[#f8faf8] via-[#fdfaf6] to-[#f4f7f4] pt-[env(safe-area-inset-top)] text-slate-900"
  >
    <a
      href="#contenido-principal"
      class="sr-only focus:not-sr-only focus:fixed focus:left-3 focus:top-3 focus:z-50 focus:rounded-xl focus:bg-white focus:px-4 focus:py-2 focus:text-sm focus:font-semibold focus:text-emerald-800 focus:shadow-lg focus:outline-none focus:ring-2 focus:ring-emerald-500"
    >
      Saltar al contenido
    </a>

    <!-- Resplandores ambientales muy suaves para mantener excelente legibilidad -->
    <div
      aria-hidden="true"
      class="pointer-events-none fixed -top-32 right-1/4 h-96 w-96 rounded-full bg-red-500/[0.05] blur-3xl"
    />
    <div
      aria-hidden="true"
      class="pointer-events-none fixed bottom-0 left-1/4 h-96 w-96 rounded-full bg-emerald-600/[0.06] blur-3xl"
    />

    <!-- Copos de nieve sutiles de fondo -->
    <div
      aria-hidden="true"
      class="pointer-events-none fixed inset-0 z-0 overflow-hidden"
    >
      <span
        v-for="flake in snowflakes"
        :key="flake.id"
        class="snowflake rounded-full bg-emerald-900/25 select-none"
        :style="{
          left: flake.left,
          width: flake.size,
          height: flake.size,
          animationDuration: flake.duration,
          animationDelay: flake.delay,
          opacity: flake.opacity,
        }"
      />
    </div>

    <!-- Header navideño sticky -->
    <header
      class="sticky top-0 z-20 border-b border-amber-200/60 bg-gradient-to-r from-[#071f1b] via-[#0d2d26] to-[#230c12] text-white shadow-md shadow-emerald-950/15 backdrop-blur-md"
    >
      <!-- Franja superior tipo bastón de caramelo -->
      <div aria-hidden="true" class="candy-stripe h-1 w-full" />

      <div
        class="relative mx-auto flex w-full max-w-5xl flex-wrap items-center justify-between gap-x-3 gap-y-2 px-3 py-2.5 sm:gap-x-4 sm:px-6 sm:py-3 lg:px-8"
      >
        <div class="shrink-0 transition-transform duration-200 hover:scale-[1.02]">
          <AppLogo inverted class="hidden sm:inline-flex" />
          <AppLogo inverted compact class="sm:hidden" />
        </div>

        <nav
          v-if="user"
          class="flex flex-1 flex-wrap items-center justify-end gap-1 sm:flex-none sm:gap-2.5"
          aria-label="Navegación principal"
        >
          <NuxtLink
            to="/"
            :aria-current="route.path === '/' ? 'page' : undefined"
            active-class="!bg-white/15 !text-amber-200 ring-1 ring-amber-300/30"
            class="whitespace-nowrap rounded-xl px-2.5 py-2 text-xs font-medium text-emerald-50/90 transition-all duration-200 hover:-translate-y-px hover:bg-white/10 hover:text-white active:translate-y-0 active:scale-[0.97] sm:px-3 sm:text-sm"
          >
            Inicio
          </NuxtLink>

          <NuxtLink
            v-if="isAdmin"
            to="/admin/dashboard"
            :aria-current="isAdminRoute ? 'page' : undefined"
            :class="[
              'whitespace-nowrap rounded-xl px-2.5 py-2 text-xs font-medium transition-all duration-200 hover:-translate-y-px active:translate-y-0 active:scale-[0.97] sm:px-3 sm:text-sm',
              isAdminRoute
                ? 'bg-white/15 text-amber-200 ring-1 ring-amber-300/30'
                : 'text-emerald-50/90 hover:bg-white/10 hover:text-white',
            ]"
          >
            Administración
          </NuxtLink>

          <!-- Insignia de rol -->
          <span
            class="inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-xs font-semibold shadow-sm sm:px-3"
            :class="
              isAdmin
                ? 'border-amber-300/40 bg-amber-400/15 text-amber-200'
                : 'border-emerald-300/30 bg-emerald-400/15 text-emerald-100'
            "
          >
            <ShieldCheck
              v-if="isAdmin"
              class="size-3.5 text-amber-300"
              aria-hidden="true"
            />
            <UserRound
              v-else
              class="size-3.5 text-emerald-300"
              aria-hidden="true"
            />
            <span class="sr-only sm:not-sr-only">{{
              isAdmin ? "Administrador" : "Participante"
            }}</span>
          </span>

          <AppButton
            variant="ghost"
            aria-label="Cerrar sesión"
            class="!text-rose-200 hover:!bg-red-500/20 hover:!text-white focus-visible:!ring-offset-[#071f1b]"
            @click="logout"
          >
            <LogOut class="size-4" aria-hidden="true" />
            <span class="hidden sm:inline">Salir</span>
          </AppButton>
        </nav>
      </div>

      <!-- Guirnalda colgante discreta debajo del header -->
      <div
        aria-hidden="true"
        class="pointer-events-none mx-auto flex max-w-4xl justify-around px-8"
      >
        <span
          v-for="(lightClass, idx) in fairyLights"
          :key="idx"
          class="twinkle-light -mb-1.5 h-2 w-2 rounded-full shadow-[0_0_8px_1px]"
          :class="lightClass"
          :style="{ animationDelay: `${idx * 0.3}s` }"
        />
      </div>
    </header>

    <!-- Contenido principal -->
    <main
      id="contenido-principal"
      tabindex="-1"
      class="main-entrance relative z-10 mx-auto w-full max-w-5xl flex-1 px-4 py-6 focus:outline-none sm:px-6 sm:py-10 lg:px-8"
    >
      <AdminNav v-if="isAdmin && isAdminRoute" class="mb-6" />
      <slot />
    </main>

    <!-- Footer festivo -->
    <footer
      class="relative z-10 border-t border-emerald-900/10 bg-white/80 backdrop-blur-sm"
    >
      <div
        class="mx-auto flex w-full max-w-5xl flex-col items-center justify-between gap-2 px-4 py-4 pb-[max(1rem,env(safe-area-inset-bottom))] text-xs text-slate-600 sm:flex-row sm:px-6 lg:px-8"
      >
        <div class="flex items-center gap-2 font-medium text-slate-700">
          <span
            class="flex h-6 w-6 items-center justify-center rounded-lg bg-red-50 text-red-600 ring-1 ring-red-600/15"
          >
            <Gift class="size-3.5" aria-hidden="true" />
          </span>
          <span>Amigo Secreto · Sorteo familiar de Navidad</span>
        </div>

        <div class="flex flex-col sm:flex-row items-center gap-2 sm:gap-4">
          <div class="flex items-center gap-1.5 text-emerald-800/75">
            <TreePine class="size-3.5" aria-hidden="true" />
            <span>¡Felices fiestas!</span>
            <Snowflake
              class="spin-slow size-3.5 text-sky-600/70"
              aria-hidden="true"
            />
          </div>

          <NuxtLink
            to="/security-tips"
            class="flex items-center gap-1.5 text-xs text-emerald-700 hover:text-emerald-900 transition-colors"
          >
            <ShieldAlert class="size-3.5" aria-hidden="true" />
            <span>Consejos de seguridad</span>
          </NuxtLink>
        </div>
      </div>
    </footer>
  </div>
</template>
