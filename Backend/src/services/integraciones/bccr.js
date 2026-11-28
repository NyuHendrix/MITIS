const env = require('../../config/env');

const BCCR_URL = 'https://gee.bccr.fi.cr/Indicadores/Suscripciones/WS/wsindicadoreseconomicos.asmx';

async function obtenerTipoCambioCompra(fechaInicio, fechaFin) {
  const soapBody = `
    <soap:Envelope xmlns:soap="http://schemas.xmlsoap.org/soap/envelope/"
                   xmlns:ws="http://ws.sdde.bccr.fi.cr">
      <soap:Body>
        <ws:ObtenerIndicadoresEconomicosXML>
          <ws:indicador>317</ws:indicador>
          <ws:fechaInicio>${fechaInicio}</ws:fechaInicio>
          <ws:fechaFin>${fechaFin}</ws:fechaFin>
          <ws:Nombre>${env.bccrEmail}</ws:Nombre>
          <ws:SubNiveles>N</ws:SubNiveles>
          <ws:CorreoElectronico>${env.bccrEmail}</ws:CorreoElectronico>
          <ws:Token>${env.bccrToken}</ws:Token>
        </ws:ObtenerIndicadoresEconomicosXML>
      </soap:Body>
    </soap:Envelope>
  `.trim();

  const response = await fetch(BCCR_URL, {
    method: 'POST',
    headers: { 'Content-Type': 'text/xml; charset=utf-8', SOAPAction: 'http://ws.sdde.bccr.fi.cr/ObtenerIndicadoresEconomicosXML' },
    body: soapBody,
  });

  if (!response.ok) throw new Error('Error al consultar BCCR');
  const xml = await response.text();
  // Parseo simplificado: se extrae el valor del XML devuelto.
  const match = xml.match(/<Datos_de_INGC011_CAT_INDICADORECONOMIC>([\s\S]*?)<\/Datos_de_INGC011_CAT_INDICADORECONOMIC>/);
  // TODO(RF-06): Implementar parseo robusto del XML.
  return { xml, match: match ? match[1] : null };
}

module.exports = { obtenerTipoCambioCompra };