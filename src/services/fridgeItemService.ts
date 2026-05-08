import { 
  collection, 
  addDoc, 
  updateDoc, 
  deleteDoc, 
  doc, 
  query, 
  where, 
  getDocs,
  onSnapshot,
  Timestamp,
  orderBy
} from 'firebase/firestore';
import { db, auth } from '../lib/firebase';
import { FridgeItem, OperationType, handleFirestoreError } from '../lib/types';
import { aiService } from '../services/aiService';

const COLLECTION_NAME = 'fridgeItems';

export const fridgeItemService = {
  async addItem(item: Omit<FridgeItem, 'id' | 'ownerId'>): Promise<string> {
    if (!auth.currentUser) throw new Error("User not authenticated");
    
    try {
      const docRef = await addDoc(collection(db, COLLECTION_NAME), {
        ...item,
        ownerId: auth.currentUser.uid,
        addedDate: Timestamp.fromDate(item.addedDate),
        expiryDate: Timestamp.fromDate(item.expiryDate),
      });

      // Trigger background prediction
      this.updatePrediction(docRef.id, {
        ...item,
        ownerId: auth.currentUser.uid
      } as FridgeItem);

      return docRef.id;
    } catch (error) {
      handleFirestoreError(error, OperationType.CREATE, COLLECTION_NAME);
      return '';
    }
  },

  async updateItem(id: string, updates: Partial<FridgeItem>): Promise<void> {
    try {
      const docRef = doc(db, COLLECTION_NAME, id);
      const firestoreUpdates: any = { ...updates };
      
      if (updates.addedDate) firestoreUpdates.addedDate = Timestamp.fromDate(updates.addedDate);
      if (updates.expiryDate) firestoreUpdates.expiryDate = Timestamp.fromDate(updates.expiryDate);

      await updateDoc(docRef, firestoreUpdates);
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, `${COLLECTION_NAME}/${id}`);
    }
  },

  async deleteItem(id: string): Promise<void> {
    try {
      await deleteDoc(doc(db, COLLECTION_NAME, id));
    } catch (error) {
      handleFirestoreError(error, OperationType.DELETE, `${COLLECTION_NAME}/${id}`);
    }
  },

  subscribeToItems(userId: string, callback: (items: FridgeItem[]) => void) {
    const q = query(
      collection(db, COLLECTION_NAME), 
      where("ownerId", "==", userId),
      orderBy("expiryDate", "asc")
    );

    return onSnapshot(q, (snapshot) => {
      const items = snapshot.docs.map(doc => {
        const data = doc.data();
        return {
          ...data,
          id: doc.id,
          addedDate: (data.addedDate as Timestamp).toDate(),
          expiryDate: (data.expiryDate as Timestamp).toDate(),
          prediction: data.prediction ? {
            ...data.prediction,
            updatedAt: (data.prediction.updatedAt as Timestamp).toDate()
          } : undefined
        } as FridgeItem;
      });
      callback(items);
    }, (error) => {
      // Don't report errors if the user has signed out
      if (auth.currentUser) {
        handleFirestoreError(error, OperationType.LIST, COLLECTION_NAME);
      } else {
        console.warn("Firestore snapshot error ignored (user logged out):", error.message);
      }
    });
  },

  async updatePrediction(itemId: string, item: FridgeItem) {
    try {
      const prediction = await aiService.predictFreshness(item);
      const docRef = doc(db, COLLECTION_NAME, itemId);
      await updateDoc(docRef, {
        prediction: {
          ...prediction,
          updatedAt: Timestamp.now()
        }
      });
    } catch (error) {
      console.error("Auto Prediction Update Failed:", error);
    }
  }
};
