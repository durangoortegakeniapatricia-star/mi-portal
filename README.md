# Mi Portal

Portal web privado con registro de usuarios, inicio de sesión, cierre de sesión y panel personal conectado a PostgreSQL de Neon.

## Publicación rápida en Vercel

1. Sube este proyecto a un repositorio de GitHub.
2. Importa el repositorio en [Vercel](https://vercel.com) (Vercel detectará `vercel.json` y `api/index.ts` automáticamente).
3. En **Project Settings → Environment Variables**, agrega `DATABASE_URL` con tu cadena de conexión de Neon PostgreSQL y despliega.
