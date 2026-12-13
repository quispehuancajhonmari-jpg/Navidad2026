<template>
  <!-- Injects <link rel="manifest"> (and nothing visual). Without it Chrome
       never fires `beforeinstallprompt`, so the install button can only fall
       back to the manual steps. -->
  <NuxtPwaManifest />
  <NuxtLayout>
    <NuxtPage />
  </NuxtLayout>
  <PwaManager />
</template>
