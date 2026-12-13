<script setup lang="ts">
import { onMounted, ref } from 'vue'
import { Snowflake, TreePine, Gift, ShieldCheck, Lock, AlertTriangle, Eye, Smartphone, Key, Users, Globe, CheckCircle2, ExternalLink } from '@lucide/vue'
import { useHead } from '#app'

interface SecuritySection {
  id: string
  title: string
  subtitle?: string
  icon: typeof Snowflake
  isIntro?: boolean
  content?: string
  highlights?: string[]
}

useHead({
  title: 'Consejos de Seguridad - Amigo Secreto',
  meta: [
    { name: 'description', content: 'Guía de seguridad digital para disfrutar de la Navidad con tranquilidad' }
  ]
})

const sections: SecuritySection[] = [
  {
    id: 'intro',
    title: '¡Esta Navidad, comparte alegría y protege tu información!',
    subtitle: 'Una pequeña guía para navegar con tranquilidad y disfrutar de las fiestas.',
    icon: Gift,
    isIntro: true
  },
  {
    id: 'codes',
    title: '1. Tus códigos son solamente tuyos',
    content: `Es posible que alguna vez hayas recibido un código por SMS, WhatsApp, correo electrónico o alguna aplicación.

Estos códigos sirven para verificar tu identidad o autorizar determinadas operaciones.

Nunca compartas estos códigos con otras personas.

Ten cuidado si alguien te llama o escribe diciendo que trabaja para un banco, una institución o un servicio técnico y te pide un código de verificación.

Aunque conozca tu nombre o algunos datos personales, no significa que sea quien dice ser.`,
    icon: Key,
    highlights: ['Nunca compartas estos códigos con otras personas']
  },
  {
    id: 'links',
    title: '2. Antes de abrir un enlace, ¡mira dos veces!',
    content: `No todos los enlaces que recibimos son seguros. Algunos mensajes intentan llevarnos a páginas falsas que imitan sitios conocidos para conseguir nuestras contraseñas o información personal.

Presta atención a mensajes como:

- ¡Felicidades, has ganado un premio!
- Tu cuenta será suspendida si no ingresas inmediatamente.
- Tienes una transferencia pendiente.
- Reclama aquí tu regalo navideño.
- Actualiza tus datos para evitar inconvenientes.

Si recibes algo parecido, no tengas prisa por abrirlo.

Comprueba quién te lo envió y visita directamente la página oficial del servicio si necesitas verificar la información.`,
    icon: Globe,
    highlights: ['No tengas prisa por abrirlo']
  },
  {
    id: 'identity',
    title: '3. No todo el mundo es quien dice ser',
    content: `Algunas personas utilizan llamadas y mensajes para hacerse pasar por familiares, trabajadores de bancos, funcionarios o personal de soporte técnico.

Pueden intentar asustarte, ofrecerte premios o decirte que existe un problema urgente.

Recuerda estas recomendaciones:

- No compartas información personal con desconocidos.
- No realices transferencias porque alguien te lo solicite inesperadamente.
- Si alguien dice ser un familiar que necesita ayuda, intenta comunicarte directamente con esa persona.
- Si tienes dudas, consulta con alguien de confianza.

No permitas que las prisas decidan por ti.`,
    icon: Users,
    highlights: ['No permitas que las prisas decidan por ti']
  },
  {
    id: 'apps',
    title: '4. Cuida lo que instalas en tu teléfono o computadora',
    content: `Algunas aplicaciones pueden parecer legítimas, pero esconder programas maliciosos capaces de comprometer tu dispositivo o información.

Para evitar inconvenientes:

- Descarga aplicaciones desde tiendas oficiales.
- Evita instalar archivos que desconocidos te envíen por WhatsApp o Telegram.
- No instales aplicaciones porque alguien te lo pida durante una llamada.
- Revisa los permisos que solicita una aplicación.
- Mantén actualizado tu dispositivo.

Si una aplicación solicita permisos que no parecen necesarios para su funcionamiento, detente y comprueba por qué los necesita.`,
    icon: Smartphone,
    highlights: ['Descarga aplicaciones desde tiendas oficiales']
  },
  {
    id: 'passwords',
    title: '5. Dale un poco más de protección a tus cuentas',
    content: `Una contraseña segura es una de las primeras barreras para proteger tu información.

Algunos consejos sencillos:

- No utilices la misma contraseña en todas tus cuentas.
- Evita utilizar fechas de nacimiento, nombres o números fáciles de adivinar.
- No compartas tus contraseñas, ni siquiera con personas que dicen ser personal técnico.
- Activa la verificación en dos pasos cuando esté disponible.
- Si sospechas que alguien conoce tu contraseña, cámbiala cuanto antes.`,
    icon: Lock,
    highlights: ['No utilices la misma contraseña en todas tus cuentas', 'Activa la verificación en dos pasos cuando esté disponible']
  },
  {
    id: 'mistakes',
    title: '6. ¿Qué hago si creo que cometí un error?',
    content: `¡No te preocupes! Lo importante es actuar a tiempo.

Si compartiste un código, abriste un enlace sospechoso o instalaste una aplicación desconocida, puedes tomar algunas medidas:

1. Cambia las contraseñas de las cuentas que podrían estar comprometidas.
2. Revisa si existen dispositivos o sesiones que no reconoces.
3. Si proporcionaste información bancaria, comunícate inmediatamente con tu banco mediante sus canales oficiales.
4. Si instalaste una aplicación sospechosa, evita ingresar contraseñas o datos importantes desde ese dispositivo hasta verificar su seguridad.
4. Conserva los mensajes y evidencias por si necesitas reportar lo sucedido.
5. Pide ayuda a alguien de confianza si no sabes cómo proceder.

No sientas vergüenza por haber caído en un engaño. Estas situaciones pueden afectar a cualquier persona. Lo importante es buscar ayuda y actuar rápidamente.`,
    icon: AlertTriangle,
    highlights: ['No sientas vergüenza por haber caído en un engaño']
  },
  {
    id: 'conclusion',
    title: 'Un último consejo antes de continuar...',
    content: `Internet nos permite estar conectados, compartir momentos y disfrutar de muchas experiencias. No se trata de tener miedo de utilizarlo, sino de aprender a hacerlo responsablemente.

Comparte estas recomendaciones con tus familiares, especialmente con los más pequeños y con las personas mayores. La seguridad digital también se construye ayudándonos entre todos.

Y recuerda:

- Tus códigos son tuyos.
- Tus contraseñas son privadas.
- No tienes que actuar con prisa.
- Siempre puedes verificar antes de confiar.`,
    icon: ShieldCheck,
    highlights: ['Tus códigos son tuyos', 'Tus contraseñas son privadas', 'No tienes que actuar con prisa', 'Siempre puedes verificar antes de confiar']
  }
]

const visibleSections = ref<Set<string>>(new Set())
const observer = ref<IntersectionObserver | null>(null)

onMounted(() => {
  observer.value = new IntersectionObserver((entries) => {
    entries.forEach((entry) => {
      if (entry.isIntersecting) {
        visibleSections.value.add(entry.target.id)
      }
    })
  }, {
    threshold: 0.1,
    rootMargin: '0px 0px -50px 0px'
  })

  sections.forEach((section) => {
    const el = document.getElementById(section.id)
    if (el) observer.value?.observe(el)
  })
})

function scrollToTop() {
  window.scrollTo({ top: 0, behavior: 'smooth' })
}
</script>

<template>
  <div class="min-h-screen bg-gradient-to-b from-[#f8faf8] via-[#fdfaf6] to-[#f4f7f4]">
    <!-- Background decorations -->
    <div aria-hidden="true" class="pointer-events-none fixed -top-32 right-1/4 h-96 w-96 rounded-full bg-red-500/[0.05] blur-3xl" />
    <div aria-hidden="true" class="pointer-events-none fixed bottom-0 left-1/4 h-96 w-96 rounded-full bg-emerald-600/[0.06] blur-3xl" />

    <!-- Snowflakes -->
    <div aria-hidden="true" class="pointer-events-none fixed inset-0 z-0 overflow-hidden">
      <span v-for="i in 18" :key="i" class="snowflake rounded-full bg-emerald-900/25 select-none"
        :style="{
          left: `${(i * 43 + 7) % 100}%`,
          width: `${4 + (i % 3) * 3}px`,
          height: `${4 + (i % 3) * 3}px`,
          animationDuration: `${11 + (i % 5) * 2.6}s`,
          animationDelay: `${-(i % 6) * 2}s`,
          opacity: 0.14 + (i % 4) * 0.05,
        }" />
    </div>

    <main class="relative z-10 mx-auto max-w-4xl px-4 py-8 sm:px-6 sm:py-12 lg:px-8">
      <!-- Header -->
      <header class="stagger-1 relative overflow-hidden rounded-3xl border border-amber-200/40 bg-gradient-to-br from-[#071f1b] via-[#0e3029] to-[#280d14] p-6 text-white shadow-lg shadow-emerald-950/15 sm:p-8">
        <Snowflake aria-hidden="true" class="spin-slow pointer-events-none absolute -right-6 -top-6 size-32 text-white/[0.06]" />
        <TreePine aria-hidden="true" class="pointer-events-none absolute -bottom-4 right-12 size-24 text-emerald-300/[0.07]" />

        <div class="relative z-10 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <span class="inline-flex items-center gap-1.5 rounded-full border border-amber-300/35 bg-amber-400/15 px-3 py-1 text-xs font-semibold text-amber-200">
              <ShieldCheck class="size-3.5 text-amber-300" aria-hidden="true" />
              Guía de Seguridad Digital
            </span>

            <h1 class="mt-3 text-2xl font-bold tracking-tight text-white sm:text-3xl">
              ¡Esta Navidad, comparte alegría
              <br />
              <span class="text-amber-300">y protege tu información</span>!
            </h1>
            <p class="mt-1.5 max-w-2xl text-sm leading-relaxed text-emerald-100/80">
              Una pequeña guía para navegar con tranquilidad y disfrutar de las fiestas.
            </p>
          </div>

          <div aria-hidden="true" class="float-gift hidden h-14 w-14 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br from-red-600 to-red-800 text-amber-200 shadow-lg shadow-red-950/40 ring-2 ring-amber-300/35 sm:flex">
            <Gift class="size-7" />
          </div>
        </div>
      </header>

      <!-- Intro -->
      <article v-for="section in sections" :key="section.id" :id="section.id"
        :class="[
          'stagger-enter transition-all duration-700 ease-out',
          visibleSections.has(section.id) ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-8'
        ]"
        class="relative overflow-hidden rounded-2xl border border-emerald-900/10 bg-white/95 p-6 shadow-sm sm:p-8 my-6"
      >
        <div
          aria-hidden="true"
          class="absolute inset-x-0 top-0 h-1"
          :class="section.id === 'intro' ? 'bg-gradient-to-r from-amber-400 via-red-500 to-emerald-600' : 'bg-gradient-to-r from-emerald-600 to-emerald-400'"
        />

        <div v-if="section.isIntro" class="text-center">
          <div class="inline-flex items-center justify-center gap-2 rounded-2xl bg-amber-100 text-amber-700 px-4 py-2 mb-4">
            <component :is="section.icon" class="size-5" aria-hidden="true" />
            <span class="text-sm font-semibold">Guía de Seguridad</span>
          </div>
          <h2 class="text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl mb-4">
            {{ section.title }}
          </h2>
          <p class="text-lg text-slate-600 max-w-2xl mx-auto">
            {{ section.subtitle }}
          </p>
        </div>

        <div v-else class="space-y-4">
          <div class="flex items-start gap-3">
            <span class="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-emerald-50 text-emerald-700 ring-1 ring-emerald-600/15">
              <component :is="section.icon" class="size-5" aria-hidden="true" />
            </span>
            <h2 class="mt-1 text-lg font-semibold text-slate-900">
              {{ section.title }}
            </h2>
          </div>

          <div class="prose prose-slate max-w-none text-slate-600 leading-relaxed space-y-3 ml-10">
            <p v-for="paragraph in (section.content ?? '').split('\n\n')" :key="paragraph" class="whitespace-pre-wrap">
              <template v-if="(section.highlights ?? []).some(h => paragraph.includes(h))">
                <span v-for="(part, idx) in paragraph.split(new RegExp(`(${ (section.highlights ?? []).join('|') })`, 'g'))" :key="idx">
                  <strong v-if="(section.highlights ?? []).includes(part)" class="text-emerald-800">{{ part }}</strong>
                  <span v-else>{{ part }}</span>
                </span>
              </template>
              <span v-else>{{ paragraph }}</span>
            </p>
          </div>

          <div v-if="(section.highlights ?? []).length" class="mt-4 flex flex-wrap gap-2">
            <span v-for="highlight in section.highlights" :key="highlight"
              class="inline-flex items-center gap-1.5 rounded-full bg-emerald-50 px-3 py-1 text-xs font-medium text-emerald-700 ring-1 ring-emerald-600/15"
            >
              <CheckCircle2 class="size-3" aria-hidden="true" />
              {{ highlight }}
            </span>
          </div>
        </div>
      </article>

      <!-- Conclusion -->
      <article class="stagger-enter relative overflow-hidden rounded-2xl border border-amber-300/50 bg-gradient-to-br from-amber-50 via-amber-100/50 to-red-50/50 p-6 shadow-sm sm:p-8 my-6 text-center"
        :class="[
          'transition-all duration-700 ease-out',
          visibleSections.has('conclusion') ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-8'
        ]"
      >
        <div aria-hidden="true" class="candy-stripe absolute inset-x-0 top-0 h-1.5" />
        <div class="inline-flex items-center justify-center gap-2 rounded-2xl bg-red-100 text-red-700 px-4 py-2 mb-4">
          <Snowflake class="size-5" aria-hidden="true" />
          <span class="text-sm font-semibold">¡Felices Fiestas!</span>
        </div>
        <h2 class="text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl mb-4">
          Que la seguridad también sea parte de esta Navidad
        </h2>
        <p class="text-lg text-slate-600 max-w-2xl mx-auto mb-6">
          Este pequeño espacio informativo es una iniciativa del desarrollador de esta aplicación, con el propósito de compartir conocimientos y contribuir a una experiencia digital más segura para todos.
        </p>
        <p class="text-lg font-semibold text-red-700">
          Disfruta del sorteo, comparte la alegría y, sobre todo, ¡cuídate mucho! 🎅
        </p>
      </article>

      <!-- Back to top button -->
      <button
        @click="scrollToTop"
        class="fixed bottom-6 right-6 z-20 flex h-12 w-12 items-center justify-center rounded-full bg-emerald-700 text-white shadow-lg shadow-emerald-950/20 hover:bg-emerald-800 transition-all duration-200 hover:scale-105 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500"
        aria-label="Volver arriba"
      >
        <svg class="size-6" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
          <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M5 10l7-7m0 0l7 7m-7-7v18" />
        </svg>
      </button>
    </main>
  </div>
</template>

<style scoped>
.stagger-enter {
  animation: staggerEnter 0.6s ease-out forwards;
}

@keyframes staggerEnter {
  from {
    opacity: 0;
    transform: translateY(20px);
  }
  to {
    opacity: 1;
    transform: translateY(0);
  }
}

.snowflake {
  animation: snowfall linear infinite;
}

@keyframes snowfall {
  0% {
    transform: translateY(-10vh) rotate(0deg);
    opacity: 0;
  }
  10% {
    opacity: 1;
  }
  90% {
    opacity: 1;
  }
  100% {
    transform: translateY(110vh) rotate(360deg);
    opacity: 0;
  }
}

.candy-stripe {
  background: repeating-linear-gradient(
    -45deg,
    #ef4444,
    #ef4444 10px,
    #f97316 10px,
    #f97316 20px,
    #eab308 20px,
    #eab308 30px,
    #22c55e 30px,
    #22c55e 40px,
    #3b82f6 40px,
    #3b82f6 50px
  );
  background-size: 70px 70px;
  animation: candyStripe 20s linear infinite;
}

@keyframes candyStripe {
  0% { background-position: 0 0; }
  100% { background-position: 70px 70px; }
}
</style>