/** The pages anybody can open, and one's own account. */
export const PUBLIC_COPY = {
  "auth.title": ["Ingrese a su clínica", "Sign in to your clinic"],
  "auth.subtitle": ["Use el correo y la contraseña de su cuenta.", "Use your account's email and password."],
  "auth.claim": ["La agenda de su clínica, siempre al día", "Your clinic's schedule, always up to date"],
  "auth.claimHint": [
    "Los pacientes confirman o cambian su cita por WhatsApp y usted ve el resultado aquí.",
    "Patients confirm or move their appointment on WhatsApp, and you see the result here.",
  ],
  "auth.art.one": ["Pediatría", "Paediatrics"],
  "auth.art.two": ["Cardiología", "Cardiology"],
  "auth.art.three": ["Ortopedia", "Orthopaedics"],
  "auth.art.confirmed": ["Confirmada", "Confirmed"],
  "auth.art.waiting": ["Sin respuesta", "No reply yet"],
  "auth.art.free": ["Libre", "Free"],
  "auth.step": ["Paso {n} de 2", "Step {n} of 2"],
  "auth.show": ["Mostrar", "Show"],
  "auth.hide": ["Ocultar", "Hide"],
  "auth.codeTitle": ["Confirme que es usted", "Confirm it is you"],
  "auth.codeFor": ["Cuenta: {email}", "Account: {email}"],
  "auth.email": ["Correo", "Email"],
  "auth.password": ["Contraseña", "Password"],
  "auth.continue": ["Continuar", "Continue"],
  "auth.codeSubtitle": [
    "Escriba los 6 dígitos que muestra ahora su aplicación de autenticación.",
    "Type the 6 digits your authenticator app shows now.",
  ],
  "auth.code": ["Código de 6 dígitos", "6-digit code"],
  "auth.submit": ["Ingresar", "Sign in"],
  "auth.startOver": ["Usar otra cuenta", "Use another account"],
  "auth.help": [
    "¿No puede ingresar? La administración de su clínica puede restablecer su acceso.",
    "Cannot sign in? Your clinic's administration can reset your access.",
  ],
  "auth.signOut": ["Salir", "Sign out"],
  "auth.signIn": ["Ingresar", "Sign in"],
  "auth.idle": [
    "La sesión se cerró porque nadie usó el panel durante 30 minutos.",
    "You were signed out because nobody used the panel for 30 minutes.",
  ],
  "auth.adminOnly": [
    "Esta sección es solo para la administración de la clínica.",
    "This section is only for the clinic's administration.",
  ],
  "role.clinic_admin": ["Administración", "Administration"],
  "role.staff": ["Personal", "Staff"],

  "activate.title": ["Active su cuenta", "Activate your account"],
  "activate.for": ["Cuenta de {name} en {clinic}. Ingresará con el correo {email}.", "Account of {name} at {clinic}. You will sign in with {email}."],
  "activate.opening": ["Abriendo el enlace…", "Opening the link…"],
  "activate.badLink": [
    "Este enlace no está completo. Ábralo tal como lo recibió, o pida uno nuevo a la administración de su clínica.",
    "This link is incomplete. Open it exactly as you received it, or ask your clinic's administration for a new one.",
  ],
  "activate.scan": [
    "1. Escanee este código con una aplicación de autenticación, como Google Authenticator o Microsoft Authenticator.",
    "1. Scan this code with an authenticator app, such as Google Authenticator or Microsoft Authenticator.",
  ],
  "activate.qr": ["Código QR para la aplicación de autenticación", "QR code for the authenticator app"],
  "activate.key": ["¿No puede escanearlo? Escriba esta clave en la aplicación:", "Cannot scan it? Type this key into the app:"],
  "activate.choose": ["2. Elija su contraseña.", "2. Choose your password."],
  "activate.confirm": ["3. Escriba el código que muestra la aplicación.", "3. Type the code the app shows."],
  "activate.submit": ["Activar la cuenta", "Activate the account"],
  "activate.done": ["Cuenta activada. Espere el siguiente código e ingrese.", "Account activated. Wait for the next code and sign in."],
  "password.new": ["Contraseña nueva", "New password"],
  "password.hint": ["Al menos 12 caracteres. Una frase es más fácil de recordar.", "At least 12 characters. A phrase is easier to remember."],
  "password.repeat": ["Repita la contraseña nueva", "Repeat the new password"],
  "password.mismatch": ["Las dos contraseñas no son iguales.", "The two passwords are not the same."],

  "account.title": ["Mi cuenta", "My account"],
  "account.password": ["Cambiar la contraseña", "Change the password"],
  "account.passwordHint": ["Las demás sesiones de su cuenta se cierran al cambiarla.", "Changing it ends every other session of your account."],
  "account.current": ["Contraseña actual", "Current password"],
  "account.changed": ["Contraseña cambiada.", "Password changed."],

  "landing.title": ["Agendamiento de citas médicas con inteligencia artificial", "Medical appointment scheduling with artificial intelligence"],
  "landing.example": ["Ejemplo de conversación", "Example conversation"],
  "landing.example.clinic": [
    "Le recordamos su cita de Cardiología el lunes a las 9:00 a. m. ¿Desea confirmarla?",
    "This is a reminder of your Cardiology appointment on Monday at 9:00 a.m. Would you like to confirm it?",
  ],
  "landing.example.patient": ["Sí, confirmo", "Yes, I confirm"],
  "landing.example.done": ["Su cita quedó confirmada. ¡Gracias!", "Your appointment is confirmed. Thank you!"],
  "landing.example.panel": ["La clínica lo ve al instante en su panel.", "The clinic sees it in its panel instantly."],
  "landing.lead": [
    "Un asistente que ayuda a clínicas y consultorios a agendar, confirmar y reprogramar citas por WhatsApp. Cuando un caso lo necesita, lo atiende una persona.",
    "An assistant that helps clinics and medical offices schedule, confirm and reschedule appointments over WhatsApp. When a case needs it, a person handles it.",
  ],
  "landing.contactUs": ["Escríbanos", "Contact us"],
  "landing.badge.whatsapp": ["Por WhatsApp", "On WhatsApp"],
  "landing.badge.human": ["Con revisión humana", "With human review"],
  "landing.badge.data": ["Datos en Colombia", "Data in Colombia"],

  "landing.how": ["Cómo funciona", "How it works"],
  "landing.how.lead": [
    "Tres pasos, sin que nadie en la clínica tenga que escribir mensaje por mensaje.",
    "Three steps, and no one at the clinic types message by message.",
  ],
  "landing.how.1.title": ["La clínica envía el recordatorio", "The clinic sends the reminder"],
  "landing.how.1.body": [
    "Antes de la consulta, el sistema le escribe al paciente por WhatsApp y le pide confirmar.",
    "Before the visit, the system messages the patient on WhatsApp and asks them to confirm.",
  ],
  "landing.how.2.title": ["El paciente responde", "The patient replies"],
  "landing.how.2.body": [
    "Confirma, pide otra fecha o escribe su duda, respondiendo con un número o un mensaje.",
    "They confirm, ask for another date, or write their question, replying with a number or a message.",
  ],
  "landing.how.3.title": ["Se resuelve o lo toma una persona", "It is resolved, or a person steps in"],
  "landing.how.3.body": [
    "El asistente confirma o reprograma la cita; si el caso lo necesita, lo atiende el personal de la clínica.",
    "The assistant confirms or reschedules the appointment; when a case needs it, the clinic's staff take over.",
  ],

  "landing.followup.title": ["Seguimiento cuando no responden", "Follow-up when there is no reply"],
  "landing.followup.body": [
    "Si el paciente no contesta, el sistema insiste y, si hace falta, avisa al personal para que llame.",
    "If the patient does not answer, the system follows up and, if needed, alerts staff to call.",
  ],
  "landing.reports.title": ["Resumen e informes", "Summary and reports"],
  "landing.reports.body": [
    "El panel muestra el día y reúne cifras como confirmaciones, inasistencias y cancelaciones.",
    "The panel shows the day and gathers figures such as confirmations, missed appointments and cancellations.",
  ],

  "landing.who": ["Para clínicas y consultorios", "For clinics and medical offices"],
  "landing.who.body": [
    "Pensado para clínicas y consultorios en Colombia, con el español y los horarios del país. Funciona con la lista de pacientes que ya tiene.",
    "Built for clinics and medical offices in Colombia, in the country's Spanish and working hours. It works with the patient list you already have.",
  ],

  "landing.market": ["Por qué importa en Colombia", "Why it matters in Colombia"],
  "landing.market.lead": [
    "Pensado para la forma en que las clínicas colombianas trabajan y los pacientes responden.",
    "Built around how Colombian clinics work and how patients respond.",
  ],
  "landing.market.1.title": ["Menos citas perdidas", "Fewer missed appointments"],
  "landing.market.1.body": [
    "Confirmar a tiempo libera cupos que otro paciente puede usar y le ahorra al personal horas de llamadas.",
    "Confirming in time frees slots another patient can use, and saves staff hours of phone calls.",
  ],
  "landing.market.2.title": ["Donde los pacientes ya están", "Where patients already are"],
  "landing.market.2.body": [
    "El recordatorio llega por WhatsApp, la aplicación que la mayoría de los pacientes usa a diario.",
    "The reminder arrives on WhatsApp, the app most patients already use every day.",
  ],
  "landing.market.3.title": ["En español y con el calendario del país", "In Spanish, with the country's calendar"],
  "landing.market.3.body": [
    "Mensajes en español de Colombia y disponibilidad que respeta los horarios y los días festivos del país.",
    "Messages in Colombian Spanish, and availability that respects the country's working hours and public holidays.",
  ],

  "landing.faq": ["Preguntas frecuentes", "Frequently asked questions"],
  "landing.faq.1.q": ["¿Reemplaza al personal de la clínica?", "Does it replace the clinic's staff?"],
  "landing.faq.1.a": [
    "No. Atiende lo repetitivo y deja en manos de una persona los casos que lo necesitan.",
    "No. It handles the repetitive part and leaves the cases that need it to a person.",
  ],
  "landing.faq.2.q": ["¿Por dónde habla con los pacientes?", "How does it talk to patients?"],
  "landing.faq.2.a": [
    "Por WhatsApp, el canal que la mayoría de los pacientes ya usa.",
    "Over WhatsApp, the channel most patients already use.",
  ],
  "landing.faq.3.q": ["¿Da consejos médicos?", "Does it give medical advice?"],
  "landing.faq.3.a": [
    "No. No da diagnósticos ni recomendaciones clínicas; esos mensajes los atiende una persona.",
    "No. It gives no diagnoses or clinical recommendations; those messages are handled by a person.",
  ],
  "landing.faq.4.q": ["¿Qué pasa con los datos de los pacientes?", "What happens with patient data?"],
  "landing.faq.4.a": [
    "Se tratan con cuidado y conforme a la normativa colombiana de protección de datos.",
    "They are handled with care and in line with Colombian data-protection rules.",
  ],

  "landing.cta.title": ["¿Quiere verlo con su clínica?", "Want to see it with your clinic?"],
  "landing.cta.body": [
    "Escríbanos y le mostramos cómo funcionaría con sus citas.",
    "Contact us and we will show you how it would work with your appointments.",
  ],

  "nav.contact": ["Contacto", "Contact"],
  "contact.lead": [
    "Escríbanos por WhatsApp, llámenos o envíenos un correo. Con gusto le mostramos cómo funcionaría con las citas de su clínica.",
    "Message us on WhatsApp, call us, or send an email. We are glad to show you how it would work with your clinic's appointments.",
  ],
  // The WhatsApp label reuses contact.whatsapp from people.ts ("Abrir WhatsApp"): one global map.
  "landing.what": ["Qué hace", "What it does"],
  "landing.confirm.title": ["Confirmación de citas", "Appointment confirmation"],
  "landing.confirm.body": [
    "Recuerda la cita al paciente y le pide confirmar antes de la consulta, para reducir las inasistencias.",
    "It reminds patients of the appointment and asks them to confirm before the visit, to reduce missed appointments.",
  ],
  "landing.move.title": ["Reprogramación sencilla", "Simple rescheduling"],
  "landing.move.body": [
    "El paciente recibe fechas disponibles y elige una respondiendo con un número.",
    "The patient receives available dates and chooses one by replying with a number.",
  ],
  "landing.panel.title": ["Panel para la clínica", "A panel for the clinic"],
  "landing.panel.body": [
    "El personal ve las citas, los casos que necesitan a una persona y el resumen del día.",
    "Staff see the appointments, the cases that need a person and a summary of the day.",
  ],
  "landing.data.title": ["Datos protegidos", "Protected data"],
  "landing.data.body": [
    "Diseñado para tratar los datos de los pacientes con cuidado, según las normas colombianas de protección de datos.",
    "Designed to handle patient data with care, following Colombian data-protection rules.",
  ],
  "landing.contact": ["Contacto", "Contact"],
  "landing.address": ["Dirección", "Address"],
  "landing.phone": ["Teléfono", "Phone"],
} as const;
