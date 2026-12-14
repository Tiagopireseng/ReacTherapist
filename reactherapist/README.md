# ReacTherapist: site e consultório digital para psicólogos

Landing page com *scroll storytelling* em 3D e uma área privada para o psicólogo gerenciar **agenda, prontuários (evoluções de caso), recebimentos via Pix e financeiro**.

**Stack:** React 19 · Vite · TypeScript · Tailwind CSS v4 · Framer Motion · three.js (React Three Fiber) · Firebase (Auth + Firestore) · Recharts

## Funcionalidades

| Área | O que faz |
|---|---|
| **Landing page** (`/`) | Partículas 3D que se transformam conforme a rolagem: caos → escuta → conexões → equilíbrio. Seções de atendimentos, sobre, eventos, FAQ e CTA, em glassmorphism. |
| **Agendamento** (`/agendar`) | O paciente vê os horários livres em tempo real e envia uma solicitação. |
| **Pagamento** (`/pagar`) | Link público com QR Code Pix e "copia e cola" no valor da sessão. |
| **Início** (`/app`) | Sessões do dia, recebido no mês, valores a receber, solicitações e evoluções pendentes. |
| **Agenda** | Grade semanal ou lista. Criar, editar e repetir sessões semanalmente; status (agendado, confirmado, realizado, faltou, cancelado). |
| **Pacientes / prontuário** | Cadastro, evoluções por sessão (demanda, procedimentos, evolução, plano), gráfico de bem-estar, histórico de sessões e pagamentos, impressão do prontuário. |
| **Financeiro** | Receitas × despesas dos últimos 6 meses, despesas por categoria, lançamentos, valores a receber e exportação CSV. |
| **Recebimentos** | Pix (BR Code oficial do Banco Central, sem intermediários ou taxas), link de pagamento por WhatsApp, link opcional de cartão. |
| **Solicitações** | Aceitar um pedido cria o paciente e agenda a sessão. Também recebe inscrições em eventos. |
| **Eventos** | Criar e publicar rodas de conversa e workshops, que aparecem na landing. |

## Rodando

```bash
cd reactherapist
npm install
npm run dev        # http://localhost:5173
npm test           # testes (gerador Pix e datas)
npm run build
```

Sem configuração, o app roda em **modo demonstração**: os dados ficam no `localStorage` do navegador, vêm preenchidos com exemplos fictícios e qualquer e-mail e senha entram na área do psicólogo.

## Produção (Firebase)

1. Crie um projeto no [Firebase](https://console.firebase.google.com). Ative **Authentication → E-mail/senha** e o **Firestore**.
2. Crie o usuário do psicólogo em *Authentication* e copie o UID dele.
3. No Firestore, crie o documento `admins/{UID}` (pode ficar vazio). Só esse usuário acessa os dados clínicos.
4. Copie `.env.example` para `.env.local` e preencha com as credenciais do app web.
5. Publique as regras de segurança e o site:
   ```bash
   npm i -g firebase-tools && firebase login
   firebase deploy --only firestore:rules
   npm run build && firebase deploy --only hosting   # ou use a Vercel (vercel.json incluso)
   ```
6. Em **Configurações**, cadastre sua chave Pix, os horários e o valor da sessão.

### Segurança e ética

- `firestore.rules` permite que visitantes apenas **criem** solicitações e leiam conteúdo público (configurações, eventos e horários ocupados, sem dados de pacientes). Prontuários, pacientes e finanças são acessíveis só ao psicólogo.
- Registros documentais devem ser guardados por pelo menos 5 anos (Resolução CFP nº 01/2009). Siga também a LGPD: dados de saúde são dados sensíveis.
