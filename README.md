# Sistema de Gestão

Projeto organizado para GitHub + Render + Supabase. O HTML original foi preservado e seu CSS/JavaScript foram separados em arquivos.

## Rodar localmente
1. Instale Node.js 20+.
2. Copie `.env.example` para `.env` e preencha as variáveis do Supabase.
3. Execute `npm install` e `npm start`.
4. Abra `http://localhost:3000`.

## Supabase
Execute `supabase/schema.sql` no SQL Editor. A função `create_organization(nome)` cria a organização e associa o usuário autenticado como owner.

## Atenção
A interface original ainda usa `localStorage` para suas telas antigas. Os arquivos de autenticação/API online e as rotas estão preparados, mas a migração da interface para sincronizar automaticamente todos os dados ainda precisa ser feita e testada. Não é ainda um SaaS pronto para produção. Nunca coloque `service_role` no navegador ou no GitHu