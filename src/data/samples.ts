export interface SampleRequest {
  id: string;
  label: string;
  note: string;
  text: string;
}

export const SAMPLE_REQUESTS: SampleRequest[] = [
  {
    id: 'very-vague',
    label: 'Very vague',
    note: 'Classic short ambiguous request',
    text: 'Build a modern website quickly for our business. Make it look clean, professional, and better than our competitors.',
  },
  {
    id: 'one-liner',
    label: 'One-liner',
    note: 'Minimal acceptance-test phrase',
    text: 'Build a modern website quickly',
  },
  {
    id: 'detailed',
    label: 'Detailed',
    note: 'Mixed confirmed facts & hidden gaps',
    text: 'We are launching a neighborhood specialty coffee roastery in Portland called Alder & Steam on October 15. We need a Shopify store to sell 6 single-origin whole-bean bags and a monthly subscription box, plus a wholesale inquiry form for local cafes. Keep the branding warm and elevated, with fast mobile checkout. Our roaster will provide product photos next week, and our budget is around $6,500.',
  },
  {
    id: 'long',
    label: 'Long brief',
    note: 'Multi-paragraph stakeholder email',
    text: 'Hi team — following up from our quick call earlier. Our clinic (Harborview Physical Therapy, three locations in Seattle) needs a full digital refresh before our busy autumn sports season. Right now patients complain they cannot find our clinic hours or book an intake appointment on their phones, and our front desk spends hours answering routine insurance questions. We definitely need online appointment booking that connects to our Jane App calendar, individual pages for our 8 physical therapists, and a clear list of accepted insurance providers. Ideally the new site feels calm, trustworthy, and super easy for older patients to navigate. We would also love some kind of patient portal or exercise video library if that makes sense, though we are not sure how complex that is. Please send over a proposal soon — we want to kick off quickly once the partners sign off.',
  },
  {
    id: 'non-english',
    label: 'Non-English (ES)',
    note: 'Spanish client message',
    text: 'Hola, necesitamos una aplicación móvil moderna para nuestra panadería artesanal en Madrid. Queremos que los clientes puedan pedir pan de masa madre para recoger en tienda y pagar con tarjeta. Lo necesitamos lo antes posible y con un diseño sencillo pero elegante.',
  },
];
