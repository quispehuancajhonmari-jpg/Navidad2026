<template>
  <!-- Injects <link rel="manifest"> (and nothing visual). Without it Chrome
       never fires `beforeinstallprompt`, so the install button can only fall
       back to the manual steps. -->
  <NuxtPwaManifest />
  <NuxtLayout>
    <NuxtPage :transition="{ name: 'page', mode: 'out-in' }" />
  </NuxtLayout>
  <PwaManager />
  <AppToast />
  <AppConfirmDialog />
</template>
