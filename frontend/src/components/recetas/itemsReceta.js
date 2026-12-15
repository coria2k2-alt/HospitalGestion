let contadorItems = 0

export function crearItemVacio() {
  contadorItems += 1

  return {
    _key: `item-${contadorItems}`,
    medicamento: '',
    dosis: '',
    frecuencia: '',
    duracion: '',
    indicaciones: '',
  }
}
