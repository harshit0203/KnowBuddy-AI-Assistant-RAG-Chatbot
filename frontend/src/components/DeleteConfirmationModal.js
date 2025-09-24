import React, { useState } from 'react';
import { AlertTriangle, Trash2, X } from 'lucide-react';
import { Modal, Backdrop, Fade } from '@mui/material';

const DeleteConfirmationModal = ({ 
  isOpen, 
  onClose, 
  onConfirm, 
  conversationTitle, 
  isDeleting = false 
}) => {
  return (
    <Modal
      open={isOpen}
      onClose={!isDeleting ? onClose : undefined}
      closeAfterTransition
      BackdropComponent={Backdrop}
      BackdropProps={{
        timeout: 300,
        sx: { backgroundColor: 'rgba(0, 0, 0, 0.8)' }
      }}
    >
      <Fade in={isOpen}>
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div className="relative w-full max-w-md rounded-2xl border border-slate-700 bg-slate-900/95 backdrop-blur-sm shadow-2xl">
            <div className="absolute inset-0 overflow-hidden rounded-2xl">
              <div className="absolute -top-10 -left-10 h-20 w-20 rounded-full bg-red-500/10 blur-2xl" />
              <div className="absolute -bottom-10 -right-10 h-20 w-20 rounded-full bg-red-500/5 blur-2xl" />
            </div>

            <div className="relative flex items-center justify-between p-6 pb-4">
              <div className="flex items-center gap-3">
                <div className="flex h-10 w-10 items-center justify-center rounded-full bg-red-500/20 ring-2 ring-red-500/30">
                  <AlertTriangle className="h-5 w-5 text-red-400" />
                </div>
                <h2 className="text-lg font-semibold text-slate-100">
                  Delete Conversation
                </h2>
              </div>
              
              {!isDeleting && (
                <button
                  onClick={onClose}
                  className="cursor-pointer flex h-8 w-8 items-center justify-center rounded-lg text-slate-400 transition-colors hover:bg-slate-800 hover:text-slate-300"
                >
                  <X className="h-4 w-4" />
                </button>
              )}
            </div>

            <div className="relative px-6 pb-2">
              <p className="text-slate-300 leading-relaxed">
                Are you sure you want to delete{' '}
                <span className="font-medium text-slate-100">
                  "{conversationTitle}"
                </span>
                ?
              </p>
              
              <div className="mt-4 rounded-xl border border-red-500/20 bg-red-500/5 p-4">
                <div className="flex gap-3">
                  <AlertTriangle className="h-5 w-5 text-red-400 flex-shrink-0 mt-0.5" />
                  <div className="space-y-2">
                    <p className="text-sm font-medium text-red-200">
                      This action cannot be undone
                    </p>
                    <ul className="text-sm text-red-300/80 space-y-1">
                      <li>• All messages in this conversation will be permanently deleted</li>
                      <li>• Any attached documents or sources will be removed</li>
                      <li>• This conversation will not be recoverable</li>
                    </ul>
                  </div>
                </div>
              </div>
            </div>

            <div className="relative flex items-center justify-end gap-3 p-6 pt-4 border-t border-slate-800/50">
              <button
                onClick={onClose}
                disabled={isDeleting}
                className="cursor-pointer rounded-xl border border-slate-700 bg-slate-800/50 px-4 py-2.5 text-sm font-medium text-slate-300 transition-colors hover:bg-slate-800 hover:text-slate-200 disabled:opacity-50 disabled:cursor-not-allowed"
              >
                Cancel
              </button>
              
              <button
                onClick={onConfirm}
                disabled={isDeleting}
                className="cursor-pointer inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-red-500 to-red-600 px-4 py-2.5 text-sm font-semibold text-white shadow-lg transition-all duration-200 hover:from-red-600 hover:to-red-700 hover:shadow-red-500/25 disabled:opacity-50 disabled:cursor-not-allowed"
              >
                {isDeleting ? (
                  <>
                    <div className="h-4 w-4 animate-spin rounded-full border-2 border-white/30 border-t-white" />
                    Deleting...
                  </>
                ) : (
                  <>
                    <Trash2 className="h-4 w-4" />
                    Delete Forever
                  </>
                )}
              </button>
            </div>
          </div>
        </div>
      </Fade>
    </Modal>
  );
};

export default DeleteConfirmationModal;
