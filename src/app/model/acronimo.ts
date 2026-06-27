export interface Acronimo {
  id: number;
  num?: number | null;
  uuhh: string;
  uuhhdesc?: string | null;
  tipo?: string | null;
}

export interface AcronimoRequest {
  num?: number | null;
  uuhh: string;
  uuhhdesc?: string | null;
  tipo?: string | null;
}

/** Unidades que en Medicina se capturan solo en COMPLEMENTARIOS (CCEE). */
export function esAcronimoOcultoEnMedicina(a: Acronimo): boolean {
  const codigo = (a.uuhh || '').trim().toUpperCase();
  const texto = `${a.uuhh || ''} ${a.uuhhdesc || ''}`.toUpperCase();
  return codigo === 'CCEE' || texto.includes('CCEE');
}

/** Unidades que en Cirugía se capturan solo en COMPLEMENTARIOS (B02, URPA). */
export function esAcronimoOcultoEnCirugia(a: Acronimo): boolean {
  const texto = `${a.uuhh || ''} ${a.uuhhdesc || ''}`.toUpperCase();
  return (
    texto.includes('BO2') ||
    texto.includes('URPA') ||
    texto.includes('ESTERILIZ')
  );
}

export function esSalaParto(a: Acronimo): boolean {
  const texto = `${a.uuhh || ''} ${a.uuhhdesc || ''}`.toUpperCase();
  return texto.includes('SALA PARTO') || texto.includes('SALA DE PARTO');
}

function ordenarAcronimosCirugia(lista: Acronimo[]): Acronimo[] {
  return [...lista].sort((a, b) => {
    const prioA = esSalaParto(a) ? 0 : 1;
    const prioB = esSalaParto(b) ? 0 : 1;
    if (prioA !== prioB) return prioA - prioB;
    const numA = a.num ?? Number.MAX_SAFE_INTEGER;
    const numB = b.num ?? Number.MAX_SAFE_INTEGER;
    if (numA !== numB) return numA - numB;
    return a.id - b.id;
  });
}

export function acronimosVisiblesEnArea(area: string | null | undefined, lista: Acronimo[]): Acronimo[] {
  if (area === 'CIRUGIA') {
    return ordenarAcronimosCirugia(lista.filter((a) => !esAcronimoOcultoEnCirugia(a)));
  }
  if (area === 'MEDICINA') {
    return lista.filter((a) => !esAcronimoOcultoEnMedicina(a));
  }
  return lista;
}
