// PLM Data Types and Mock Data

export type UserRole = 'Engineering User' | 'Approver' | 'Operations User' | 'Admin';

export interface User {
  id: string;
  name: string;
  email: string;
  role: UserRole;
  avatar?: string;
}

export interface Product {
  id: string;
  name: string;
  currentVersion: string;
  salePrice: number;
  costPrice: number;
  status: 'Active' | 'Archived';
  createdAt: string;
  updatedAt: string;
  attachments: string[];
}

export interface ProductVersion {
  id: string;
  productId: string;
  version: string;
  createdAt: string;
  status: 'Current' | 'Previous';
}

export interface BomComponent {
  id: string;
  componentProduct: string;
  quantity: number;
}

export interface BomOperation {
  id: string;
  name: string;
  time: number;
  workCenter: string;
}

export interface BillOfMaterials {
  id: string;
  productId: string;
  productName: string;
  version: string;
  components: BomComponent[];
  operations: BomOperation[];
  status: 'Active' | 'Archived';
  createdAt: string;
  updatedAt: string;
}

export type EcoType = 'Product' | 'BoM';
export type EcoStage = 'New' | 'Approval' | 'Done';

export interface EcoProductChange {
  oldSalePrice: number;
  newSalePrice: number;
  oldCostPrice: number;
  newCostPrice: number;
  addedAttachments: string[];
  removedAttachments: string[];
}

export interface EcoComponentChange {
  componentId: string;
  componentName: string;
  oldQuantity: number;
  newQuantity: number;
}

export interface EcoOperationChange {
  operationId: string;
  operationName: string;
  oldTime: number;
  newTime: number;
  workCenter: string;
}

export interface EngineeringChangeOrder {
  id: string;
  title: string;
  type: EcoType;
  productId: string;
  productName: string;
  bomId?: string;
  bomVersion?: string;
  createdBy: string;
  effectiveDate: string;
  stage: EcoStage;
  versionUpdate: boolean;
  productChanges?: EcoProductChange;
  componentChanges?: EcoComponentChange[];
  operationChanges?: EcoOperationChange[];
  createdAt: string;
  updatedAt: string;
}

export interface AuditLogEntry {
  id: string;
  action: string;
  user: string;
  timestamp: string;
  details: string;
  data?: any;
  bomId?: string;
}

export interface EcoStageConfig {
  id: string;
  name: string;
  sequence: number;
  approvalRequired: boolean;
  isFinalStage: boolean;
}

export interface ApprovalRule {
  id: string;
  stage: string;
  role: UserRole;
  mandatory: boolean;
}

// Mock Data
export const currentUser: User = {
  id: '1',
  name: 'John Mitchell',
  email: 'john.mitchell@company.com',
  role: 'Engineering User',
};

export const users: User[] = [
  currentUser,
  { id: '2', name: 'Sarah Chen', email: 'sarah.chen@company.com', role: 'Approver' },
  { id: '3', name: 'Mike Rodriguez', email: 'mike.rodriguez@company.com', role: 'Operations User' },
  { id: '4', name: 'Emma Thompson', email: 'emma.thompson@company.com', role: 'Admin' },
];

export const products: Product[] = [
  {
    id: '1',
    name: 'iPhone 17',
    currentVersion: '3.2.1',
    salePrice: 1299.00,
    costPrice: 450.00,
    status: 'Active',
    createdAt: '2025-08-15',
    updatedAt: '2026-03-10',
    attachments: ['spec-sheet.pdf', 'design-files.zip'],
  },
  {
    id: '2',
    name: 'Wooden Table',
    currentVersion: '2.0.0',
    salePrice: 599.00,
    costPrice: 180.00,
    status: 'Active',
    createdAt: '2025-06-20',
    updatedAt: '2026-02-28',
    attachments: ['assembly-guide.pdf'],
  },
  {
    id: '3',
    name: 'Laptop Frame',
    currentVersion: '1.5.0',
    salePrice: 89.00,
    costPrice: 32.00,
    status: 'Active',
    createdAt: '2025-09-01',
    updatedAt: '2026-03-15',
    attachments: ['cad-drawings.dwg', 'material-specs.pdf'],
  },
  {
    id: '4',
    name: 'Steel Cabinet',
    currentVersion: '1.2.0',
    salePrice: 349.00,
    costPrice: 120.00,
    status: 'Archived',
    createdAt: '2024-11-10',
    updatedAt: '2025-12-01',
    attachments: ['dimensions.pdf'],
  },
  {
    id: '5',
    name: 'Office Chair Pro',
    currentVersion: '4.1.0',
    salePrice: 449.00,
    costPrice: 165.00,
    status: 'Active',
    createdAt: '2025-03-22',
    updatedAt: '2026-03-18',
    attachments: ['ergonomics-report.pdf', 'fabric-samples.zip'],
  },
];

export const productVersions: ProductVersion[] = [
  { id: '1', productId: '1', version: '3.2.1', createdAt: '2026-03-10', status: 'Current' },
  { id: '2', productId: '1', version: '3.2.0', createdAt: '2026-02-15', status: 'Previous' },
  { id: '3', productId: '1', version: '3.1.0', createdAt: '2026-01-08', status: 'Previous' },
  { id: '4', productId: '1', version: '3.0.0', createdAt: '2025-11-20', status: 'Previous' },
  { id: '5', productId: '2', version: '2.0.0', createdAt: '2026-02-28', status: 'Current' },
  { id: '6', productId: '2', version: '1.1.0', createdAt: '2025-12-10', status: 'Previous' },
];

export const billsOfMaterials: BillOfMaterials[] = [
  {
    id: '1',
    productId: '1',
    productName: 'iPhone 17',
    version: '3.2.1',
    components: [
      { id: '1', componentProduct: 'OLED Display Panel', quantity: 1 },
      { id: '2', componentProduct: 'A19 Processor Chip', quantity: 1 },
      { id: '3', componentProduct: 'Battery Cell 5000mAh', quantity: 1 },
      { id: '4', componentProduct: 'Camera Module', quantity: 3 },
      { id: '5', componentProduct: 'Aluminum Frame', quantity: 1 },
      { id: '6', componentProduct: 'Glass Back Panel', quantity: 1 },
      { id: '7', componentProduct: 'Screws (T5)', quantity: 12 },
    ],
    operations: [
      { id: '1', name: 'Component Assembly', time: 45, workCenter: 'Assembly Line A' },
      { id: '2', name: 'Quality Testing', time: 15, workCenter: 'QC Station 1' },
      { id: '3', name: 'Firmware Installation', time: 10, workCenter: 'Software Station' },
      { id: '4', name: 'Final Packaging', time: 5, workCenter: 'Packaging Line' },
    ],
    status: 'Active',
    createdAt: '2025-08-20',
    updatedAt: '2026-03-10',
  },
  {
    id: '2',
    productId: '2',
    productName: 'Wooden Table',
    version: '2.0.0',
    components: [
      { id: '1', componentProduct: 'Oak Wood Top', quantity: 1 },
      { id: '2', componentProduct: 'Wooden Legs', quantity: 4 },
      { id: '3', componentProduct: 'Metal Brackets', quantity: 8 },
      { id: '4', componentProduct: 'Wood Screws', quantity: 24 },
      { id: '5', componentProduct: 'Felt Pads', quantity: 4 },
    ],
    operations: [
      { id: '1', name: 'Wood Cutting', time: 30, workCenter: 'Woodshop A' },
      { id: '2', name: 'Sanding', time: 20, workCenter: 'Finishing Station' },
      { id: '3', name: 'Assembly', time: 25, workCenter: 'Assembly Line B' },
      { id: '4', name: 'Finishing & Polish', time: 35, workCenter: 'Finishing Station' },
      { id: '5', name: 'Quality Inspection', time: 10, workCenter: 'QC Station 2' },
    ],
    status: 'Active',
    createdAt: '2025-06-25',
    updatedAt: '2026-02-28',
  },
  {
    id: '3',
    productId: '3',
    productName: 'Laptop Frame',
    version: '1.5.0',
    components: [
      { id: '1', componentProduct: 'Aluminum Sheet', quantity: 2 },
      { id: '2', componentProduct: 'Hinge Assembly', quantity: 2 },
      { id: '3', componentProduct: 'Mounting Points', quantity: 6 },
      { id: '4', componentProduct: 'Screws (M2)', quantity: 18 },
    ],
    operations: [
      { id: '1', name: 'CNC Machining', time: 60, workCenter: 'CNC Station 1' },
      { id: '2', name: 'Deburring', time: 15, workCenter: 'Finishing Station' },
      { id: '3', name: 'Anodizing', time: 45, workCenter: 'Surface Treatment' },
      { id: '4', name: 'Assembly', time: 20, workCenter: 'Assembly Line A' },
    ],
    status: 'Active',
    createdAt: '2025-09-05',
    updatedAt: '2026-03-15',
  },
];

export const engineeringChangeOrders: EngineeringChangeOrder[] = [
  {
    id: '1',
    title: 'Update iPhone 17 Camera Specs',
    type: 'Product',
    productId: '1',
    productName: 'iPhone 17',
    createdBy: 'John Mitchell',
    effectiveDate: '2026-04-01',
    stage: 'Approval',
    versionUpdate: true,
    productChanges: {
      oldSalePrice: 1299.00,
      newSalePrice: 1349.00,
      oldCostPrice: 450.00,
      newCostPrice: 480.00,
      addedAttachments: ['camera-upgrade-specs.pdf'],
      removedAttachments: [],
    },
    createdAt: '2026-03-15',
    updatedAt: '2026-03-18',
  },
  {
    id: '2',
    title: 'Wooden Table Material Change',
    type: 'BoM',
    productId: '2',
    productName: 'Wooden Table',
    bomId: '2',
    bomVersion: '2.0.0',
    createdBy: 'Sarah Chen',
    effectiveDate: '2026-03-25',
    stage: 'New',
    versionUpdate: true,
    componentChanges: [
      { componentId: '1', componentName: 'Oak Wood Top', oldQuantity: 1, newQuantity: 1 },
      { componentId: '2', componentName: 'Wooden Legs', oldQuantity: 4, newQuantity: 4 },
      { componentId: '3', componentName: 'Metal Brackets', oldQuantity: 8, newQuantity: 10 },
      { componentId: '4', componentName: 'Wood Screws', oldQuantity: 24, newQuantity: 28 },
    ],
    operationChanges: [
      { operationId: '3', operationName: 'Assembly', oldTime: 25, newTime: 30, workCenter: 'Assembly Line B' },
    ],
    createdAt: '2026-03-18',
    updatedAt: '2026-03-18',
  },
  {
    id: '3',
    title: 'Laptop Frame Weight Reduction',
    type: 'BoM',
    productId: '3',
    productName: 'Laptop Frame',
    bomId: '3',
    bomVersion: '1.5.0',
    createdBy: 'Mike Rodriguez',
    effectiveDate: '2026-04-15',
    stage: 'Done',
    versionUpdate: true,
    componentChanges: [
      { componentId: '1', componentName: 'Aluminum Sheet', oldQuantity: 2, newQuantity: 2 },
      { componentId: '4', componentName: 'Screws (M2)', oldQuantity: 18, newQuantity: 14 },
    ],
    operationChanges: [
      { operationId: '1', operationName: 'CNC Machining', oldTime: 60, newTime: 55, workCenter: 'CNC Station 1' },
    ],
    createdAt: '2026-02-20',
    updatedAt: '2026-03-10',
  },
  {
    id: '4',
    title: 'Office Chair Fabric Update',
    type: 'Product',
    productId: '5',
    productName: 'Office Chair Pro',
    createdBy: 'Emma Thompson',
    effectiveDate: '2026-04-20',
    stage: 'Approval',
    versionUpdate: false,
    productChanges: {
      oldSalePrice: 449.00,
      newSalePrice: 449.00,
      oldCostPrice: 165.00,
      newCostPrice: 172.00,
      addedAttachments: ['new-fabric-samples.pdf'],
      removedAttachments: ['fabric-samples.zip'],
    },
    createdAt: '2026-03-17',
    updatedAt: '2026-03-19',
  },
  {
    id: '5',
    title: 'iPhone 17 Battery Upgrade',
    type: 'BoM',
    productId: '1',
    productName: 'iPhone 17',
    bomId: '1',
    bomVersion: '3.2.1',
    createdBy: 'John Mitchell',
    effectiveDate: '2026-05-01',
    stage: 'New',
    versionUpdate: true,
    componentChanges: [
      { componentId: '3', componentName: 'Battery Cell 5000mAh', oldQuantity: 1, newQuantity: 1 },
    ],
    operationChanges: [
      { operationId: '1', operationName: 'Component Assembly', oldTime: 45, newTime: 48, workCenter: 'Assembly Line A' },
    ],
    createdAt: '2026-03-20',
    updatedAt: '2026-03-20',
  },
];

export const auditLogs: AuditLogEntry[] = [
  { id: '1', action: 'Product Created', user: 'John Mitchell', timestamp: '2026-03-20 14:32', details: 'Created product: Office Chair Pro' },
  { id: '2', action: 'ECO Submitted', user: 'Sarah Chen', timestamp: '2026-03-19 11:15', details: 'Submitted ECO: Wooden Table Material Change' },
  { id: '3', action: 'ECO Approved', user: 'Emma Thompson', timestamp: '2026-03-18 16:45', details: 'Approved ECO: iPhone 17 Camera Specs' },
  { id: '4', action: 'BoM Updated', user: 'Mike Rodriguez', timestamp: '2026-03-17 09:20', details: 'Updated BoM for Laptop Frame v1.5.0' },
  { id: '5', action: 'Product Archived', user: 'Emma Thompson', timestamp: '2026-03-15 13:00', details: 'Archived product: Steel Cabinet' },
  { id: '6', action: 'ECO Created', user: 'John Mitchell', timestamp: '2026-03-14 10:30', details: 'Created ECO: iPhone 17 Camera Specs' },
  { id: '7', action: 'Version Released', user: 'Sarah Chen', timestamp: '2026-03-12 15:00', details: 'Released version 2.0.0 for Wooden Table' },
  { id: '8', action: 'ECO Applied', user: 'Mike Rodriguez', timestamp: '2026-03-10 11:45', details: 'Applied ECO: Laptop Frame Weight Reduction' },
];

export const ecoStages: EcoStageConfig[] = [
  { id: '1', name: 'New', sequence: 1, approvalRequired: false, isFinalStage: false },
  { id: '2', name: 'Approval', sequence: 2, approvalRequired: true, isFinalStage: false },
  { id: '3', name: 'Done', sequence: 3, approvalRequired: false, isFinalStage: true },
];

export const approvalRules: ApprovalRule[] = [
  { id: '1', stage: 'Approval', role: 'Approver', mandatory: true },
  { id: '2', stage: 'Approval', role: 'Admin', mandatory: false },
  { id: '3', stage: 'Done', role: 'Operations User', mandatory: true },
];

// Helper functions
export function getProductById(id: string): Product | undefined {
  return products.find(p => p.id === id);
}

export function getBomById(id: string): BillOfMaterials | undefined {
  return billsOfMaterials.find(b => b.id === id);
}

export function getEcoById(id: string): EngineeringChangeOrder | undefined {
  return engineeringChangeOrders.find(e => e.id === id);
}

export function getProductVersions(productId: string): ProductVersion[] {
  return productVersions.filter(v => v.productId === productId);
}

export function getBomsForProduct(productId: string): BillOfMaterials[] {
  return billsOfMaterials.filter(b => b.productId === productId);
}

export function getEcosForProduct(productId: string): EngineeringChangeOrder[] {
  return engineeringChangeOrders.filter(e => e.productId === productId);
}
