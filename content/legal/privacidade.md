**Política de Privacidade — AGENVA**

*Última atualização: 09/12/2026*

Esta política explica quais dados o AGENVA coleta, por que coleta,
com quem os compartilha, por quanto tempo os mantém e quais são os
seus direitos pela **LGPD (Lei 13.709/2018)**.

## 1. Dados que coletamos (mapa de dados)

Coletamos apenas o necessário para o funcionamento da agenda.
Não coletamos CPF — o campo foi removido do produto.

**Sobre o profissional (você):**
- Nome, e-mail e telefone (cadastro/login via Google/Firebase)
- Nome do negócio, segmento de atuação e horários de trabalho
- Token de atualização do Google Calendar, se você conectar a agenda
  (armazenado criptografado)
- Token de dispositivo (FCM) para notificações push

**Sobre os clientes que você cadastra:**
- Nome e WhatsApp (obrigatórios para o agendamento)
- E-mail, aniversário, endereço e notas (opcionais)

**Sobre os agendamentos:**
- Serviço, data, hora, status e origem (app ou link público)

**Financeiro (cobranças):**
- Cobranças geradas via Asaas: valor, vencimento e situação
- O AGENVA **não armazena dados de cartão** em nenhuma hipótese

**Segurança e auditoria:**
- Endereço IP em **hash SHA-256 com salt** (nunca em texto legível)
- User-agent e registros de auditoria das ações administrativas

## 2. Bases legais (art. 7º da LGPD)

- **Execução de contrato**: funcionamento da agenda e cobrança da
  assinatura que você contratou.
- **Obrigação legal**: cumprimento de obrigações fiscais e requisições
  legais ou judiciais.
- **Legítimo interesse**: segurança da plataforma e prevenção a abusos
  (logs de acesso e auditoria).
- **Consentimento**: envio de mensagens de marketing (opt-in, revogável)
  e conexão do Google Calendar.

Não usamos seus dados nem os dados dos seus clientes para publicidade
de terceiros.

## 3. Compartilhamento e transferência internacional

Seus dados **não são vendidos**. Compartilhamos apenas com os
prestadores abaixo, cada um com a finalidade e a localidade indicadas:

| Prestador | Dados | Localidade |
|---|---|---|
| Firebase/Google | E-mail/telefone para autenticação (login) | EUA |
| Supabase | Banco de dados PostgreSQL da API (contas, clientes, agendamentos e financeiro) | região do provedor |
| Hostinger | Site, painel administrativo (hcdn) e API da plataforma (VM própria) | Brasil/EUA |
| Resend | E-mails transacionais (ex.: confirmações) | EUA |
| Asaas | Subconta e cobranças (se ativar recebimento online) | Brasil |

A transferência internacional (arts. 33 a 36 da LGPD) ocorre somente
com prestadores que oferecem garantias contratuais de proteção de
dados. O **Asaas** processa tudo no Brasil.

## 4. Retenção de dados

- **Sua conta**: enquanto estiver ativa.
- **Clientes e agendamentos**: enquanto sua conta existir.
- **Logs de acesso**: mínimo de **seis meses** (art. 15 do Marco Civil
  da Internet, Lei 12.965/2014).
- **Backups**: até 30 dias.

## 5. Seus direitos (art. 18 da LGPD)

A qualquer momento você pode solicitar:
- **Acesso** aos seus dados
- **Correção** de dados incompletos ou desatualizados
- **Anonimização** de dados não essenciais
- **Portabilidade** dos dados em **formato JSON** — solicitação ao
  Encarregado (seção 7), com entrega pelo mesmo canal
- **Eliminação** — a exclusão da conta elimina os dados **imediatamente**,
  em uma única transação
- **Informação** sobre compartilhamentos
- **Revogação** de consentimentos (marketing, Google Calendar)
- **Oposição** ao tratamento baseado em legítimo interesse (art. 18, IX)

## 6. Como exercer seus direitos

- **No app**: Configurações → Excluir conta
- **Pelo painel** (administradores): exportação por tenant
- **Pelo DPO**: canal da seção 7

## 7. Encarregado de dados (DPO)

**Rafael Zendron, Encarregado de Proteção de Dados — AGENVA**
(art. 41, § 2º, da LGPD).
Canal: WhatsApp **(13) 99787-0601** e e-mail
**atendimento@agenva.app.br** (monitorados).

## 8. Autoridade Nacional (ANPD)

Você tem direito a reclamar do tratamento dos seus dados junto à
**ANPD** (art. 18-B da LGPD): https://www.gov.br/anpd

## 9. Dados dos SEUS clientes

Você é o **controlador** dos dados dos seus clientes — o AGENVA é
apenas **operador**. Se um cliente seu pedir os próprios dados ou a
exclusão deles, o pedido é com você, e o app te dá as ferramentas
para atender (excluir cliente apaga o registro do banco).

## 10. Incidentes de segurança (art. 48)

Em caso de incidente que possa causar risco relevante a você,
comunicaremos a **ANPD e os titulares afetados em prazo razoável**
(art. 48 da LGPD). Medidas de proteção em vigor: TLS em trânsito, controle de acesso por
papel (RBAC de administradores), registro de auditoria append-only e
backup automatizado duas vezes ao dia, com retenção de 30 dias.

## 11. Menores de idade

O app não é direcionado a menores de 16 anos sem consentimento dos
responsáveis (art. 14 da LGPD).

## 12. Contato e alterações

Dúvidas sobre esta política: WhatsApp **(13) 99787-0601** ou e-mail **atendimento@agenva.app.br**.
Esta política pode ser atualizada; a data no topo indica a versão
vigente, e mudanças relevantes serão comunicadas no app.
