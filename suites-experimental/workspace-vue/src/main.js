import { createApp } from "vue";
import { VueQueryPlugin } from "@tanstack/vue-query";
import App from "./App.vue";
import { queryClient } from "./queryCache.js";
import "./styles.css";

const app = createApp(App);
app.use(VueQueryPlugin, { queryClient });
app.mount("#app");
