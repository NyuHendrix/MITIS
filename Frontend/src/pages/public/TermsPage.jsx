import { Link } from 'react-router-dom';

/**
 * @module src/pages/public/TermsPage
 * @responsibility Términos públicos y límite de responsabilidad.
 * @requirements RF-19
 */
export default function TermsPage() {
  return (
    <section>
      <p className="panel-head__eyebrow">Versión 1.0 · noviembre de 2026</p>
      <h1>Términos y condiciones</h1>
      <p>Al crear una cuenta o utilizar MITIS, aceptas estos términos. Si no estás de acuerdo, no completes el registro ni utilices el servicio.</p>
      <h2>1. El servicio</h2>
      <p>MITIS ofrece herramientas digitales para organizar información de comercios, consultar indicadores y apoyar tareas operativas. Las funciones disponibles pueden variar según la configuración de la cuenta.</p>
      <h2>2. Cuenta y responsabilidades</h2>
      <p>Debes proporcionar información correcta, mantener protegidas tus credenciales y notificarnos si sospechas que alguien accedió a tu cuenta sin autorización. Eres responsable de contar con permiso para cargar y utilizar la información de tu comercio y de otras personas.</p>
      <h2>3. Uso responsable de la información</h2>
      <p>Utiliza MITIS conforme a la ley y a la finalidad para la que fue diseñado. No intentes acceder a cuentas o datos ajenos, interferir con el servicio ni cargar contenido que no tengas derecho a procesar.</p>
      <h2>4. Indicadores y funciones de inteligencia artificial</h2>
      <p>Los cálculos, resúmenes y recomendaciones son herramientas de apoyo y pueden contener errores o estar incompletos. Verifica los datos y resultados antes de tomar decisiones financieras, contables, fiscales o comerciales. MITIS no sustituye el criterio de un profesional ni emite estados financieros legales.</p>
      <h2>5. Disponibilidad y cambios</h2>
      <p>Podemos actualizar o mantener funciones para mejorar el servicio, procurando informar los cambios relevantes. No se garantiza disponibilidad ininterrumpida; cuando sea posible, comunicaremos mantenimientos que afecten el acceso.</p>
      <h2>6. Suspensión y cierre</h2>
      <p>Puedes dejar de usar el servicio y solicitar la eliminación de tu cuenta desde los canales disponibles en MITIS. Podemos limitar temporalmente el acceso si es necesario para proteger cuentas, datos o el funcionamiento del servicio. Los registros sujetos a obligaciones legales podrán conservarse durante el plazo que corresponda.</p>
      <h2>7. Propiedad intelectual</h2>
      <p>La plataforma y sus elementos pertenecen a sus titulares. Estos términos te conceden un permiso limitado, personal y no transferible para usar el servicio mientras mantengas tu cuenta activa.</p>
      <h2>8. Privacidad y legislación</h2>
      <p>El tratamiento de datos personales se describe en la <Link to="/privacidad">Política de privacidad</Link>. Estos términos se interpretan conforme a la legislación aplicable de Costa Rica, incluida la Ley N.º 8968.</p>
      <h2>9. Actualizaciones de estos términos</h2>
      <p>Si realizamos cambios materiales, publicaremos la versión actualizada y solicitaremos una nueva aceptación cuando corresponda. La versión y fecha vigentes se muestran al inicio de este documento.</p>
    </section>
  );
}
