// data.js — Lista de alimentos baseada em dados INSA / CHUC
const ALIMENTOS_DB = [
  // CEREAIS E DERIVADOS
  { grupo: "Cereais e Derivados", nome: "Arroz branco cozido",       hc: 28.7, fonte: "INSA" },
  { grupo: "Cereais e Derivados", nome: "Arroz integral cozido",     hc: 23.5, fonte: "INSA" },
  { grupo: "Cereais e Derivados", nome: "Massa cozida (esparguete)", hc: 25.0, fonte: "INSA" },
  { grupo: "Cereais e Derivados", nome: "Pão de trigo",              hc: 47.5, fonte: "INSA" },
  { grupo: "Cereais e Derivados", nome: "Pão de centeio",            hc: 45.8, fonte: "INSA" },
  { grupo: "Cereais e Derivados", nome: "Pão integral",              hc: 41.2, fonte: "INSA" },
  { grupo: "Cereais e Derivados", nome: "Flocos de aveia",           hc: 58.7, fonte: "INSA" },
  { grupo: "Cereais e Derivados", nome: "Farinha de trigo",          hc: 73.0, fonte: "INSA" },
  { grupo: "Cereais e Derivados", nome: "Semolina",                  hc: 72.0, fonte: "INSA" },
  { grupo: "Cereais e Derivados", nome: "Cuscuz cozido",             hc: 23.2, fonte: "INSA" },
  { grupo: "Cereais e Derivados", nome: "Polenta cozida",            hc: 13.5, fonte: "INSA" },
  { grupo: "Cereais e Derivados", nome: "Torradas",                  hc: 65.3, fonte: "INSA" },
  { grupo: "Cereais e Derivados", nome: "Bolachas Maria",            hc: 74.9, fonte: "INSA" },
  { grupo: "Cereais e Derivados", nome: "Bolachas água e sal",       hc: 68.0, fonte: "INSA" },
  { grupo: "Cereais e Derivados", nome: "Corn flakes",               hc: 83.6, fonte: "INSA" },

  // LEGUMINOSAS
  { grupo: "Leguminosas",         nome: "Feijão vermelho cozido",    hc: 17.8, fonte: "INSA" },
  { grupo: "Leguminosas",         nome: "Feijão branco cozido",      hc: 18.2, fonte: "INSA" },
  { grupo: "Leguminosas",         nome: "Grão-de-bico cozido",       hc: 16.8, fonte: "INSA" },
  { grupo: "Leguminosas",         nome: "Lentilhas cozidas",         hc: 17.5, fonte: "INSA" },
  { grupo: "Leguminosas",         nome: "Ervilhas cozidas",          hc: 9.0,  fonte: "INSA" },
  { grupo: "Leguminosas",         nome: "Favas cozidas",             hc: 12.0, fonte: "INSA" },

  // TUBÉRCULOS
  { grupo: "Tubérculos",          nome: "Batata cozida",             hc: 16.8, fonte: "INSA" },
  { grupo: "Tubérculos",          nome: "Batata assada",             hc: 21.0, fonte: "INSA" },
  { grupo: "Tubérculos",          nome: "Batata frita",              hc: 33.5, fonte: "INSA" },
  { grupo: "Tubérculos",          nome: "Batata-doce cozida",        hc: 20.1, fonte: "INSA" },
  { grupo: "Tubérculos",          nome: "Puré de batata",            hc: 14.5, fonte: "INSA" },

  // VEGETAIS
  { grupo: "Vegetais",            nome: "Cenoura crua",              hc: 7.3,  fonte: "INSA" },
  { grupo: "Vegetais",            nome: "Cenoura cozida",            hc: 6.0,  fonte: "INSA" },
  { grupo: "Vegetais",            nome: "Brócolos cozidos",          hc: 3.5,  fonte: "INSA" },
  { grupo: "Vegetais",            nome: "Cebola crua",               hc: 7.6,  fonte: "INSA" },
  { grupo: "Vegetais",            nome: "Tomate cru",                hc: 3.5,  fonte: "INSA" },
  { grupo: "Vegetais",            nome: "Alface crua",               hc: 1.8,  fonte: "INSA" },
  { grupo: "Vegetais",            nome: "Espinafres cozidos",        hc: 2.0,  fonte: "INSA" },
  { grupo: "Vegetais",            nome: "Courgette cozida",          hc: 2.2,  fonte: "INSA" },
  { grupo: "Vegetais",            nome: "Pepino cru",                hc: 2.4,  fonte: "INSA" },
  { grupo: "Vegetais",            nome: "Pimento vermelho cru",      hc: 4.6,  fonte: "INSA" },
  { grupo: "Vegetais",            nome: "Milho cozido",              hc: 18.7, fonte: "INSA" },
  { grupo: "Vegetais",            nome: "Abóbora cozida",            hc: 5.5,  fonte: "INSA" },
  { grupo: "Vegetais",            nome: "Couve portuguesa cozida",   hc: 3.8,  fonte: "INSA" },

  // FRUTAS
  { grupo: "Frutas",              nome: "Maçã",                      hc: 11.8, fonte: "INSA" },
  { grupo: "Frutas",              nome: "Pera",                      hc: 10.2, fonte: "INSA" },
  { grupo: "Frutas",              nome: "Banana",                    hc: 20.9, fonte: "INSA" },
  { grupo: "Frutas",              nome: "Laranja",                   hc: 8.5,  fonte: "INSA" },
  { grupo: "Frutas",              nome: "Uvas",                      hc: 16.1, fonte: "INSA" },
  { grupo: "Frutas",              nome: "Melão",                     hc: 8.2,  fonte: "INSA" },
  { grupo: "Frutas",              nome: "Melancia",                  hc: 7.2,  fonte: "INSA" },
  { grupo: "Frutas",              nome: "Kiwi",                      hc: 9.8,  fonte: "INSA" },
  { grupo: "Frutas",              nome: "Manga",                     hc: 13.7, fonte: "INSA" },
  { grupo: "Frutas",              nome: "Morangos",                  hc: 6.1,  fonte: "INSA" },
  { grupo: "Frutas",              nome: "Pêssego",                   hc: 9.0,  fonte: "INSA" },
  { grupo: "Frutas",              nome: "Ameixa",                    hc: 10.0, fonte: "INSA" },
  { grupo: "Frutas",              nome: "Ananás",                    hc: 12.4, fonte: "INSA" },
  { grupo: "Frutas",              nome: "Figo fresco",               hc: 12.7, fonte: "INSA" },

  // LACTICÍNIOS
  { grupo: "Lacticínios",         nome: "Leite meio gordo",          hc: 4.7,  fonte: "INSA" },
  { grupo: "Lacticínios",         nome: "Leite gordo",               hc: 4.5,  fonte: "INSA" },
  { grupo: "Lacticínios",         nome: "Iogurte natural",           hc: 4.0,  fonte: "INSA" },
  { grupo: "Lacticínios",         nome: "Iogurte de fruta",          hc: 14.0, fonte: "INSA" },
  { grupo: "Lacticínios",         nome: "Queijo fresco",             hc: 2.0,  fonte: "INSA" },
  { grupo: "Lacticínios",         nome: "Queijo flamengo",           hc: 1.5,  fonte: "INSA" },
  { grupo: "Lacticínios",         nome: "Requeijão",                 hc: 2.5,  fonte: "INSA" },

  // BEBIDAS
  { grupo: "Bebidas",             nome: "Sumo de laranja natural",   hc: 8.8,  fonte: "INSA" },
  { grupo: "Bebidas",             nome: "Refrigerante cola",         hc: 10.6, fonte: "INSA" },
  { grupo: "Bebidas",             nome: "Cerveja",                   hc: 3.5,  fonte: "INSA" },
  { grupo: "Bebidas",             nome: "Vinho tinto",               hc: 2.0,  fonte: "INSA" },
  { grupo: "Bebidas",             nome: "Leite de soja",             hc: 2.5,  fonte: "INSA" },

  // DOCES E AÇÚCARES
  { grupo: "Doces e Açúcares",    nome: "Açúcar branco",             hc: 99.8, fonte: "INSA" },
  { grupo: "Doces e Açúcares",    nome: "Mel",                       hc: 79.7, fonte: "INSA" },
  { grupo: "Doces e Açúcares",    nome: "Chocolate de leite",        hc: 56.9, fonte: "INSA" },
  { grupo: "Doces e Açúcares",    nome: "Chocolate negro (70%)",     hc: 32.7, fonte: "INSA" },
  { grupo: "Doces e Açúcares",    nome: "Gelado de baunilha",        hc: 22.5, fonte: "INSA" },
  { grupo: "Doces e Açúcares",    nome: "Pastel de nata",            hc: 38.5, fonte: "CHUC" },

  // CARNES E PEIXE (referência — baixo HC)
  { grupo: "Carnes e Peixe",      nome: "Frango assado (sem pele)",  hc: 0.0,  fonte: "INSA" },
  { grupo: "Carnes e Peixe",      nome: "Bacalhau cozido",           hc: 0.0,  fonte: "INSA" },
  { grupo: "Carnes e Peixe",      nome: "Atum em lata (água)",       hc: 0.0,  fonte: "INSA" },
  { grupo: "Carnes e Peixe",      nome: "Salmão grelhado",           hc: 0.0,  fonte: "INSA" },
];
