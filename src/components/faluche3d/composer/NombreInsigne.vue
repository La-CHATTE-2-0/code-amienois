<script setup lang="ts">
import { EXEMPLAIRES_MAX } from "../../../core/insignesVelours";

defineProps<{ nom: string }>();
const nombre = defineModel<number>({ default: 1 });

const bouton = { variant: "outlined", density: "comfortable" } as const;
</script>

<template>
    <div class="nombre" role="group" :aria-label="`Nombre : ${nom}`">
        <v-btn v-bind="bouton" icon="mdi-minus" aria-label="Un de moins" :disabled="nombre <= 1" @click="nombre--" />
        <output class="nombre__valeur">×{{ nombre }}</output>
        <v-btn
            v-bind="bouton"
            icon="mdi-plus"
            aria-label="Un de plus"
            :disabled="nombre >= EXEMPLAIRES_MAX"
            @click="nombre++"
        />
    </div>
</template>

<style scoped>
.nombre {
    display: flex;
    align-items: center;
    gap: 4px;
    margin: 0 0 8px 40px;
}

.nombre__valeur {
    min-width: 2.5rem;
    text-align: center;
    font-weight: 600;
}
</style>
