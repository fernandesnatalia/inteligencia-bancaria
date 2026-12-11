export function clientIdentifier(idCliente: number): string {
    return `CLI-${String(idCliente).padStart(8, '0')}`;
}