
import { Product } from './types';

export const INITIAL_PRODUCTS: Product[] = [
  {
    id: '1',
    name: 'Ração Golden Gatos Castrados',
    price: 159.90,
    category: 'Rações',
    description: 'Ração premium para gatos adultos castrados sabor frango.',
    image: 'https://picsum.photos/seed/catfood/400/300',
    stock: 25
  },
  {
    id: '2',
    name: 'Arranhador Torre Gigante',
    price: 349.00,
    category: 'Brinquedos',
    description: 'Torre de 1.5m com sisal e pelúcia para gatos.',
    image: 'https://picsum.photos/seed/cat-tree/400/300',
    stock: 5
  },
  {
    id: '3',
    name: 'Cama Nuvem Lavável P',
    price: 89.90,
    category: 'Caminhas',
    description: 'Cama ultra macia estilo nuvem para cães e gatos pequenos.',
    image: 'https://picsum.photos/seed/pet-bed/400/300',
    stock: 12
  },
  {
    id: '4',
    name: 'Coleira Peitoral Refletiva',
    price: 45.00,
    category: 'Acessórios',
    description: 'Peitoral ajustável com costura refletiva para passeios noturnos.',
    image: 'https://picsum.photos/seed/harness/400/300',
    stock: 30
  },
  {
    id: '5',
    name: 'Banho e Tosa Completo',
    price: 120.00,
    category: 'Serviços',
    description: 'Serviço completo de higiene para cães de porte médio.',
    image: 'https://picsum.photos/seed/grooming/400/300',
    stock: 99
  }
];

export const INITIAL_CATEGORIES = ['Rações', 'Brinquedos', 'Caminhas', 'Acessórios', 'Serviços', 'Farmácia'];
