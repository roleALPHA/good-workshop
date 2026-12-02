---
title: Facturas
description: Cuándo llega la factura mensual, qué significa su estado y dónde descargarla.
sidebar:
  order: 4
---

:::note
Esta página solo se aplica a GoodWorkshop Cloud. Las facturas solo las ven los administradores.
:::

GoodWorkshop Cloud factura mensualmente, a mes vencido. Cada mes tiene una factura; todas están
reunidas en **Facturación**.

## Cuándo llega la factura

Al terminar un mes natural se factura lo generado en ese mes:

| Modelo      | En la factura                                                                  |
| ----------- | ------------------------------------------------------------------------------ |
| Por usuario | los usuarios-mes, es decir, cada miembro activo de forma proporcional por días |
| Por taller  | el número de talleres creados en ese mes                                       |

Se aplica el precio vigente al comienzo del mes facturado. Un cambio de precio que entra en
vigor más tarde no modifica una factura en curso. Los límites de mes son días naturales en
Viena, donde se emite la factura.

La factura llega por correo al **Correo de facturación** y se paga en un plazo de 14 días desde
la fecha de factura; la fecha de vencimiento figura en la factura y en **Facturación**. La
factura está en alemán si el espacio de trabajo se registró en alemán; si no, en inglés.

:::tip
Si un mes sale a cero euros (por ejemplo, porque un cupón lo cubre por completo), no hay
factura para ese mes.
:::

## Pagar una factura

Hay dos maneras:

- **Por transferencia** a la cuenta que figura en la factura, con el número de factura como
  concepto.
- **En línea:** en **Facturas**, haz clic en **Pagar ahora** junto a la factura pendiente. En
  una pestaña nueva se abre la página de pago de esa factura, en el portal de clientes de nuestra
  contabilidad en `rolealpha.odoo.com`. No necesitas una cuenta allí. Según tu país, pagas con
  tarjeta, PayPal, Klarna o domiciliación SEPA; Stripe tramita el pago.

En ambos casos, la beneficiaria es roleALPHA GmbH, que opera GoodWorkshop; así figura también en
la factura. GoodWorkshop nunca ve ni guarda datos de pago.

Unos diez minutos después de que se contabilice el pago, la factura aparece como **pagada**.
Cuánto tarda la contabilización depende de la forma de pago:

- **Tarjeta y PayPal:** al momento.
- **Domiciliación SEPA:** unos días hábiles bancarios. Hasta entonces, la factura sigue
  **pendiente**.
- **Transferencia:** cuando ha llegado y se ha asignado a la factura.

:::tip
Si una factura ya está vencida, págala con tarjeta o PayPal: queda saldada en pocos minutos y un
espacio de trabajo en solo lectura sigue funcionando por sí solo.
:::

## Descargar una factura

1. Abre el menú de la cuenta arriba a la derecha y, en **Administración**, elige
   **Facturación**.
2. Desplázate hasta **Facturas**. Allí aparece cada factura con **Mes**, **Importe** y
   **Estado**.
3. Haz clic en **Descargar factura**. Al lado aparece el número de factura.

Recibes la factura como archivo, exactamente tal como se envió. Si aparece
**Documento pendiente**, la factura está emitida pero el archivo todavía no está disponible;
aparecerá por sí solo.

Si todavía no hay ninguna factura, aparece «Todavía no hay facturas.» Es normal durante la
prueba y en el primer mes después.

## Qué significa el estado

| Estado             | Significado                                                                                                    |
| ------------------ | -------------------------------------------------------------------------------------------------------------- |
| **en preparación** | El mes está calculado y la factura se está emitiendo.                                                          |
| **en revisión**    | La factura espera una aclaración antes de emitirse, por ejemplo si no se ha podido confirmar un número de IVA. |
| **pendiente**      | La factura está emitida y aún no se ha pagado. Al lado aparecen «vence el …» y **Pagar ahora**.                |
| **vencida**        | La fecha de vencimiento ha pasado sin que llegara el pago. **Pagar ahora** sigue apareciendo al lado.          |
| **pagada**         | Listo.                                                                                                         |

## Si una factura está vencida

Si una factura sigue sin pagarse en su fecha de vencimiento, aparece como **vencida** y enviamos
un recordatorio de pago amable al **Correo de facturación**. Si se ha cruzado con tu pago, todo
está en orden.

| Cuándo                                             | Qué ocurre                                                                            |
| -------------------------------------------------- | ------------------------------------------------------------------------------------- |
| en la fecha de vencimiento                         | La factura pasa a **vencida**; recibes un recordatorio de pago.                       |
| 7 días después del vencimiento, aún sin pagar      | El espacio de trabajo pasa a **Solo lectura** y recibes un aviso de impago con plazo. |
| 14 días después del aviso de impago, aún sin pagar | Se bloquea el acceso. Exportar sigue siendo posible.                                  |

Tus contenidos se conservan en cualquier caso y se pueden exportar. En cuanto llega el pago, todo
se reabre por sí solo. Una factura que hayamos anulado ya no se debe. Los detalles están en
[Precios y facturación](/es/cloud/pricing-and-billing/).

## Corregir los datos de facturación

El nombre de la empresa, la dirección, el número de IVA y el correo de facturación los cambias
en **Datos de facturación**, en la misma página. Un cambio se aplica a las siguientes facturas.

:::caution[Empresas de otros países de la UE]
Sin un número de IVA válido no podemos emitirte una factura sin IVA. La facturación del mes
afectado queda entonces **en revisión** hasta que se aclare el número.
:::

## Preguntas sobre una factura

Escríbenos mediante **Soporte** en el menú de la cuenta e indica el mes o el número de factura.
El formulario envía automáticamente el espacio de trabajo, el rol y el idioma.

## Véase también

- [Precios y facturación](/es/cloud/pricing-and-billing/)
- [Cupones](/es/cloud/vouchers/)
- [Soporte](/es/troubleshooting/support/)
