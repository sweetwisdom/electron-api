import { createApp } from 'vue'
import Toolbar from './Toolbar.vue'
import ArcoVue from '@arco-design/web-vue'
import '@arco-design/web-vue/dist/arco.css'

const app = createApp(Toolbar)
app.use(ArcoVue)
app.mount('#toolbar')
