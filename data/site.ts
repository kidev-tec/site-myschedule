// ADR-S02 — Conteúdo local tipado: fonte única de todo texto comercial do site.
// Zero backend, zero fetch. Preços só entram após G-S2 (artefato aprovado).

/** R4/G-S5 — URL canônica provisória. Única fonte de canonical/OG/sitemap.
 *  Atualizar aqui (e em public/sitemap.xml) somente após o domínio definitivo. */
const rawSiteUrl = (process.env.NUXT_PUBLIC_SITE_URL || 'https://agenva.app.br').trim().replace(/\/+$/, '')
// Sem esquema, canonical/OG/JSON-LD viram caminhos relativos (bug visto em produção).
export const siteUrl = /^https?:\/\//i.test(rawSiteUrl) ? rawSiteUrl : `https://${rawSiteUrl}`

export const site = {
  brand: {
    name: 'AGENVA',
    tagline: 'Agenda e clientes na palma da mão',
  },

  seo: {
    title: 'AGENVA — Agenda para beleza, estética e bem-estar',
    description:
      'Organize seus atendimentos, clientes e horários com o AGENVA. Uma agenda para autônomos, MEIs, salões de beleza, barbearias e profissionais de estética e bem-estar.',
  },

  nav: [
    { href: '/#como-funciona', label: 'Como funciona' },
    { href: '/#funcionalidades', label: 'Funcionalidades' },
    { href: '/#precos', label: 'Preços' },
    { href: '/#faq', label: 'FAQ' },
    { href: '/assinatura', label: 'Minha assinatura' },
  ],

  // SPEC-site-posicionamento v1.0.0 — copy congelada do posicionamento fase 1
  hero: {
    eyebrow: 'BELEZA, ESTÉTICA E BEM-ESTAR',
    title: 'Organize seus atendimentos em uma só agenda.',
    subtitle:
      'O AGENVA é para quem atende por conta própria, como autônomo ou MEI, e para equipes de salões de beleza, barbearias e espaços de estética e bem-estar.',
    primaryCta: 'Baixar o app',
    secondaryCta: 'Falar no WhatsApp',
    proof: 'Teste grátis por 7 dias. Planos mensal e anual.',
  },

  steps: [
    {
      title: 'Crie sua conta',
      description:
        'Baixe o app e crie sua conta em poucos minutos. Login simples com sua conta Google.',
    },
    {
      title: 'Configure sua agenda e serviços',
      description:
        'Defina seus horários de trabalho, serviços e duração dos atendimentos. O app se adapta à sua rotina.',
    },
    {
      title: 'Compartilhe e gerencie agendamentos',
      description:
        'Divulgue seu link público de agendamento e receba, confirme ou recuse marcações direto no app.',
    },
  ],

  // Públicos da fase comercial 1 (SPEC-site-posicionamento RF-P3).
  // Capacidades multi-segmento do app permanecem no onboarding/presets — só a
  // comunicação pública muda.
  segments: [
    {
      title: 'Autônomos e MEIs da beleza',
      description:
        'Organize seus atendimentos, gerencie seus horários e ofereça uma experiência mais profissional aos seus clientes.',
      image: '/segments/autonomos-meis-beleza.webp',
    },
    {
      title: 'Salões de beleza',
      description:
        'Organize os horários do salão, os serviços e os atendimentos da sua equipe em um só lugar.',
      image: '/segments/saloes-beleza.webp',
    },
    {
      title: 'Barbearias',
      description:
        'Gerencie seus horários de cortes e serviços de barba, mantendo a rotina de atendimentos organizada.',
      image: '/segments/barbearias.webp',
    },
    {
      title: 'Estética',
      description:
        'Organize seus procedimentos estéticos, horários e relacionamento com seus clientes.',
      image: '/segments/estetica.webp',
    },
    {
      title: 'Bem-estar',
      description:
        'Organize suas sessões e disponibilize uma experiência de agendamento mais prática para seus clientes.',
      image: '/segments/bem-estar.webp',
    },
  ],

  features: [
    {
      icon: 'calendar',
      title: 'Agenda de atendimentos',
      description:
        'Visualize e organize seus atendimentos por dia, crie bloqueios e controle tudo pelo celular.',
    },
    {
      icon: 'users',
      title: 'Cadastro de clientes',
      description:
        'Guarde nome, WhatsApp e histórico de cada cliente para um atendimento mais próximo.',
    },
    {
      icon: 'whatsapp',
      title: 'WhatsApp integrado',
      description:
        'Converse com o cliente direto pelo WhatsApp a partir do agendamento — sem perder tempo procurando número.',
    },
    {
      icon: 'google',
      title: 'Google Calendar',
      description:
        'Sincronize seus atendimentos com o Google Calendar para manter sua rotina sempre em dia.',
    },
    {
      icon: 'card',
      title: 'Pagamentos',
      description:
        'Receba pelos seus serviços com cobrança recorrente integrada (Asaas) — assinatura mensal do app e pagamentos dos clientes.',
    },
  ],

  pricing: {
    // Valores vêm do painel (GET /v1/plans) — nada de preço fixo aqui.
    heading: 'Planos e preços',
    loading: 'Planos mensal e anual. Carregando preços…',
    unavailable: 'Planos mensal e anual. Veja os preços atuais em Minha assinatura.',
    trial: 'Teste grátis por 7 dias.',
    cta: 'Assinar agora',
  },

  faq: [
    {
      question: 'Para quem é o AGENVA?',
      answer:
        'Para profissionais autônomos e pequenos negócios de atendimento — barbearias, salões de beleza e profissionais da área da beleza que querem organizar a agenda e receber agendamentos de clientes por um link público.',
    },
    {
      question: 'Como meus clientes agendam comigo?',
      answer:
        'Você compartilha seu link público de agendamento. O cliente escolhe o serviço e o horário, e o agendamento entra no seu app como pendente — você confirma ou recusa.',
    },
    {
      question: 'Preciso pagar para usar?',
      answer:
        'Sim. Para criar e editar agendamentos é necessária uma assinatura ativa, no plano mensal ou anual. Os preços atuais estão na seção Preços, e a assinatura é feita aqui no site, em Minha assinatura. Você pode cancelar quando quiser; seus dados permanecem acessíveis em modo somente leitura.',
    },
    {
      question: 'Posso cancelar quando quiser?',
      answer:
        'Sim. No plano mensal, você cancela aqui no site, em Minha assinatura, e usa até o fim do período já pago. O plano anual não renova sozinho. Os seus dados permanecem acessíveis em modo somente leitura depois disso.',
    },
    {
      question: 'O que acontece com meus dados e os dos meus clientes?',
      answer:
        'Seus dados não são vendidos nem compartilhados com terceiros, exceto com a infraestrutura necessária para operar o serviço e quando exigido por lei. Você é o controlador dos dados dos seus clientes — a política completa está na nossa Política de Privacidade.',
    },
    {
      question: 'Como falo com o suporte?',
      answer:
        'Pelo WhatsApp (13) 99787-0601 ou e-mail atendimento@agenva.app.br. Buscamos 99% de disponibilidade, mas o serviço pode passar por manutenções periódicas.',
    },
  ],

  downloads: {
    // G-S1 (Ezequias): URL HTTPS do TestFlight. Vazio = CTA desabilitado.
    testflightUrl: '',
    // Play Store: SEMPRE sem URL falsa — rótulo "Em breve".
    playStoreLabel: 'Em breve no Google Play',
  },

  contact: {
  whatsappLabel: '(13) 99787-0601',
  whatsappUrl: 'https://wa.me/5513997870601',
  // Confirmado 08/12 (Ezequias criou a caixa) — SPEC RF-P5
  email: 'atendimento@agenva.app.br',
  // Formato schema.org usado no JSON-LD (app.vue)
  telephone: '+55-13-99787-0601',
  },

  legal: {
    lastUpdated: '03/12/2026',
    // Ambos os documentos reescritos na mesma data (SPEC-seguranca-lgpd)
    termsUpdated: '03/12/2026',
    privacyPath: '/privacidade',
    termsPath: '/termos',
  },
} as const

export type Site = typeof site
