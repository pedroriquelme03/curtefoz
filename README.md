# Curte Foz

Portal de Foz do Iguaçu: conecta turistas a atrativos, restaurantes, hotéis, guias, taxistas e motoristas privados.

## Rodar no celular (Expo Go)

Precisa do Node.js 22+ no computador e do Expo Go (SDK 58) no celular, os dois na mesma rede Wi-Fi.

```
cd apps/mobile
npm install
npx expo start
```

Leia o QR code com a câmera (iPhone) ou com o Expo Go (Android). Se não conectar, use `npx expo start --tunnel`.

## Onde mexer

- `apps/mobile/src/theme.ts`: cores (60% branco, 30% verde, 10% amarelo) e fontes
- `apps/mobile/src/data.ts`: categorias, cadastros e links com UTM
- `apps/mobile/src/app/`: telas

Os cadastros com `sample: true` são fictícios. A foto `hero-cataratas.jpg` foi recortada do layout de referência e é provisória: troque por uma com direito de uso antes de publicar.

Fotos ilustrativas do Unsplash (licença Unsplash), em `apps/mobile/assets/`:

- `brasa-da-fronteira.jpg`: photo-1544025162-d76694265947
- `cantina-tres-rios.jpg`: photo-1621996346565-e3dbc646d9a9
- `sabor-do-levante.jpg`: photo-1555939594-58d7cb561ad1
- `resort-mata-verde.jpg`: photo-1566073771259-6a8506099945
- `hotel-avenida-foz.jpg`: photo-1611892440504-42a792e24d32
- `emporio-da-mata.jpg`: photo-1528698827591-e19ccd7bc23d
