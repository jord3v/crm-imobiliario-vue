// ViaCEP address autofill (https://viacep.com.br) — no key needed.
// Returns neighborhood/city/state for a valid CEP, or null when the CEP
// does not exist or the service is unreachable (the user then types manually).

export interface ViaCepAddress {
  neighborhood: string
  city: string
  state: string
}

export async function fetchAddressByZip(zipCode: string): Promise<ViaCepAddress | null> {
  const cep = zipCode.replace(/\D/g, '')
  if (cep.length !== 8) return null
  try {
    const res = await fetch(`https://viacep.com.br/ws/${cep}/json/`)
    if (!res.ok) return null
    const data = (await res.json()) as {
      erro?: boolean
      bairro?: string
      localidade?: string
      uf?: string
    }
    if (data.erro || !data.localidade || !data.uf) return null
    return {
      neighborhood: data.bairro ?? '',
      city: data.localidade,
      state: data.uf,
    }
  } catch {
    return null
  }
}
