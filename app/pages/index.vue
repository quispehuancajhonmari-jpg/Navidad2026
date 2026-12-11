<script setup lang="ts">
import {
  CheckCircle2,
  Gift,
  KeyRound,
  RefreshCw,
  ShieldCheck,
  Snowflake,
  Sparkles,
  TreePine,
  UserRound,
} from "@lucide/vue";

useHead({ title: "Inicio" });

const user = useAuthUser();
const isAdmin = computed(() => user.value?.accountType === "admin");

const assignmentState = ref<"idle" | "loading" | "success" | "error">("idle");
const assignmentResult = ref("");
const assignmentError = ref("");

async function checkMyAssignment() {
  assignmentState.value = "loading";
  assignmentResult.value = "";
  assignmentError.value = "";

  try {
    const res = await $fetch<{ assignment: unknown }>("/api/me/assignment");
    assignmentResult.value = JSON.stringify(res, null, 2);
    assignmentState.value = "success";
  } catch (e: any) {
    assignmentError.value =
      e?.data?.statusMessage || "No se pudo consultar tu asignación";
    assignmentState.value = "error";
  }
}
</script>

<template>
  <div class="space-y-6">
    <!-- Banner de bienvenida festivo -->
    <header
      class="stagger-1 relative overflow-hidden rounded-3xl border border-amber-200/40 bg-gradient-to-br from-[#071f1b] via-[#0e3029] to-[#280d14] p-6 text-white shadow-lg shadow-emerald-950/15 sm:p-8"
    >
      <!-- Adornos sutiles de fondo -->
      <Snowflake
        aria-hidden="true"
        class="spin-slow pointer-events-none absolute -right-6 -top-6 size-32 text-white/[0.06]"
      />
      <TreePine
        aria-hidden="true"
        class="pointer-events-none absolute -bottom-4 right-12 size-24 text-emerald-300/[0.07]"
      />

      <div
        class="relative z-10 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between"
      >
        <div>
          <span
            class="inline-flex items-center gap-1.5 rounded-full border border-emerald-300/30 bg-emerald-400/15 px-3 py-1 text-xs font-semibold text-emerald-200"
          >
            <Sparkles class="size-3.5 text-amber-300" aria-hidden="true" />
            Sesión verificada
          </span>

          <h1
            class="mt-3 text-2xl font-bold tracking-tight text-white sm:text-3xl"
          >
            ¡Hola,
            <span class="text-amber-300">{{
              user?.displayName || user?.username
            }}</span
            >!
          </h1>
          <p
            class="mt-1.5 max-w-2xl text-sm leading-relaxed text-emerald-100/80"
          >
            Esta pantalla confirma tu identidad en el sorteo familiar. Las
            funciones del evento se habilitarán en las siguientes fases.
          </p>
        </div>

        <div
          aria-hidden="true"
          class="float-gift hidden h-14 w-14 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br from-red-600 to-red-800 text-amber-200 shadow-lg shadow-red-950/40 ring-2 ring-amber-300/35 sm:flex"
        >
          <Gift class="size-7" />
        </div>
      </div>
    </header>

    <!-- Tarjetas de Identidad y Sesión -->
    <section class="grid gap-4 sm:grid-cols-2">
      <!-- Tarjeta Identidad -->
      <article
        class="stagger-2 group relative overflow-hidden rounded-2xl border border-emerald-900/10 bg-white/95 p-5 shadow-sm transition-all duration-200 hover:-translate-y-0.5 hover:shadow-md"
      >
        <div
          aria-hidden="true"
          class="absolute inset-x-0 top-0 h-1 bg-gradient-to-r from-emerald-600 to-emerald-400"
        />

        <div
          class="flex items-center gap-2.5 text-sm font-semibold text-slate-900"
        >
          <span
            class="flex h-8 w-8 items-center justify-center rounded-xl bg-emerald-50 text-emerald-700 ring-1 ring-emerald-600/15"
          >
            <component
              :is="isAdmin ? ShieldCheck : UserRound"
              class="size-4"
              aria-hidden="true"
            />
          </span>
          <span>Identidad</span>
        </div>

        <dl class="mt-4 space-y-2.5 text-sm">
          <div
            class="flex items-center justify-between gap-4 border-b border-slate-100 pb-2"
          >
            <dt class="text-slate-500">Usuario</dt>
            <dd class="font-medium text-slate-900">{{ user?.username }}</dd>
          </div>
          <div
            class="flex items-center justify-between gap-4 border-b border-slate-100 pb-2"
          >
            <dt class="text-slate-500">Nombre</dt>
            <dd class="font-medium text-slate-900">
              {{ user?.displayName || "—" }}
            </dd>
          </div>
          <div
            class="flex items-center justify-between gap-4 border-b border-slate-100 pb-2"
          >
            <dt class="text-slate-500">Rol</dt>
            <dd>
              <span
                class="inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-semibold"
                :class="
                  isAdmin
                    ? 'bg-amber-50 text-amber-800 ring-1 ring-amber-600/20'
                    : 'bg-emerald-50 text-emerald-800 ring-1 ring-emerald-600/20'
                "
              >
                {{ isAdmin ? "Administrador" : "Participante" }}
              </span>
            </dd>
          </div>
          <div class="flex items-center justify-between gap-4">
            <dt class="text-slate-500">Estado</dt>
            <dd
              class="inline-flex items-center gap-1.5 font-medium text-slate-900"
            >
              <span
                class="h-2 w-2 rounded-full bg-emerald-500"
                aria-hidden="true"
              />
              {{ user?.status }}
            </dd>
          </div>
        </dl>
      </article>

      <!-- Tarjeta Familia y sesión -->
      <article
        class="stagger-3 group relative overflow-hidden rounded-2xl border border-red-900/10 bg-white/95 p-5 shadow-sm transition-all duration-200 hover:-translate-y-0.5 hover:shadow-md"
      >
        <div
          aria-hidden="true"
          class="absolute inset-x-0 top-0 h-1 bg-gradient-to-r from-red-700 via-red-500 to-amber-400"
        />

        <div
          class="flex items-center gap-2.5 text-sm font-semibold text-slate-900"
        >
          <span
            class="flex h-8 w-8 items-center justify-center rounded-xl bg-red-50 text-red-700 ring-1 ring-red-600/15"
          >
            <KeyRound class="size-4" aria-hidden="true" />
          </span>
          <span>Familia y sesión</span>
        </div>

        <dl class="mt-4 space-y-3 text-sm">
          <div
            class="flex items-center justify-between gap-4 border-b border-slate-100 pb-2.5"
          >
            <dt class="text-slate-500">Familia</dt>
            <dd
              class="rounded-md bg-slate-100 px-2 py-0.5 font-mono text-xs font-medium text-slate-800"
            >
              {{ user?.familyId || "Sin familia (administrador)" }}
            </dd>
          </div>
          <div>
            <dt class="text-slate-500">ID de sesión</dt>
            <dd
              class="mt-1.5 break-all rounded-lg border border-slate-200/80 bg-slate-50/80 px-2.5 py-1.5 font-mono text-xs text-slate-700"
            >
              {{ user?.id }}
            </dd>
          </div>
        </dl>
      </article>
    </section>

    <!-- Alerta de Administrador -->
    <AppAlert
      v-if="isAdmin"
      class="stagger-4"
      variant="info"
      title="Sesión administrativa"
    >
      La gestión de familias, participantes y eventos se habilitará en la fase
      de módulos administrativos.
    </AppAlert>

    <!-- Sección Mi asignación (Participantes) -->
    <section
      v-else
      class="stagger-4 relative overflow-hidden rounded-2xl border border-amber-300/50 bg-white/95 p-5 shadow-sm sm:p-6"
    >
      <!-- Borde superior tipo bastón de caramelo -->
      <div
        aria-hidden="true"
        class="candy-stripe absolute inset-x-0 top-0 h-1.5"
      />

      <div class="flex items-start gap-3">
        <div
          class="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-red-50 text-red-700 ring-1 ring-red-600/15"
        >
          <Gift class="size-5" aria-hidden="true" />
        </div>
        <div>
          <h2 class="text-base font-semibold text-slate-900">Mi asignación</h2>
          <p class="mt-1 text-sm text-slate-600">
            Consulta autorizada: el servidor resuelve tu resultado a partir de
            tu sesión, nunca de un ID enviado por el navegador.
          </p>
        </div>
      </div>

      <div class="mt-4">
        <AppButton
          variant="festive"
          :loading="assignmentState === 'loading'"
          @click="checkMyAssignment"
        >
          <RefreshCw
            v-if="assignmentState !== 'loading'"
            class="size-4"
            aria-hidden="true"
          />
          Consultar mi asignación
        </AppButton>
      </div>

      <div v-if="assignmentState === 'loading'" class="mt-4">
        <LoadingSpinner label="Consultando resultado en el trineo…" />
      </div>

      <AppAlert
        v-else-if="assignmentState === 'error'"
        class="mt-4"
        variant="error"
      >
        {{ assignmentError }}
      </AppAlert>

      <div
        v-else-if="assignmentState === 'success'"
        class="reveal-box mt-4 rounded-xl border border-emerald-200 bg-gradient-to-br from-emerald-50 to-amber-50/40 p-4"
      >
        <p
          class="flex items-center gap-2 text-sm font-semibold text-emerald-900"
        >
          <CheckCircle2 class="size-4 text-emerald-600" aria-hidden="true" />
          Respuesta autorizada
        </p>
        <pre
          class="mt-2.5 overflow-x-auto rounded-lg border border-emerald-900/10 bg-white/80 p-3 text-xs text-emerald-950"
          >{{ assignmentResult }}</pre
        >
      </div>
    </section>

    <!-- Estado vacío cuando no hay sorteo activo -->
    <div v-if="!isAdmin" class="stagger-4">
      <EmptyState
        title="Aún no hay evento activo"
        description="Cuando un administrador ejecute el sorteo del evento vigente, tu ruleta navideña aparecerá aquí."
      />
    </div>
  </div>
</template>
