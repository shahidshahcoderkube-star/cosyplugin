/**
 * admin.js
 * Central admin JavaScript controller for the Cosy Appointments plugin.
 *
 * Organized using the Object-Literal Namespace pattern inside a single
 * secure jQuery ready wrapper to prevent global scope pollution and
 * avoid duplicate event handler conflicts.
 *
 * Modules:
 *  - CosyMediaAdmin   : Handles approve/reject actions for provider media uploads.
 *  - CosyOrdersAdmin  : Handles the order details modal (open, populate, close).
 */
jQuery(document).ready(function ($) {
    'use strict';

    // =========================================================================
    // MODULE: CosyAlert
    // Premium custom confirm dialog and toast notification system.
    // Replaces all native browser confirm() and alert() calls.
    // =========================================================================
    const CosyAlert = {

        /**
         * confirm
         * Shows a beautiful confirm dialog.
         * @param {object} opts - { title, message, confirmText, cancelText, type, onConfirm }
         */
        confirm: function (opts) {
            const defaults = {
                title:       opts.title       || 'Are you sure?',
                message:     opts.message     || 'This action cannot be undone.',
                confirmText: opts.confirmText || 'Yes, proceed',
                cancelText:  opts.cancelText  || 'Cancel',
                type:        opts.type        || 'danger',   // warning | danger | info | success
                onConfirm:   opts.onConfirm   || function () {}
            };

            const iconMap = {
                warning: 'fa-solid fa-triangle-exclamation',
                danger:  'fa-solid fa-trash-can',
                info:    'fa-solid fa-circle-info',
                success: 'fa-solid fa-circle-check'
            };
            const iconClass  = iconMap[defaults.type] || iconMap.warning;
            const btnClass   = defaults.type === 'danger' ? '' : ' info-btn';

            const $overlay = $(`
                <div id="cosy-sweet-overlay">
                    <div id="cosy-sweet-dialog">
                        <div class="cosy-sweet-icon ${defaults.type}">
                            <i class="${iconClass}"></i>
                        </div>
                        <p class="cosy-sweet-title">${defaults.title}</p>
                        <p class="cosy-sweet-message">${defaults.message}</p>
                        <div class="cosy-sweet-actions">
                            <button class="cosy-sweet-btn cosy-sweet-btn-confirm${btnClass}" id="cosy-sweet-ok">${defaults.confirmText}</button>
                            <button class="cosy-sweet-btn cosy-sweet-btn-cancel" id="cosy-sweet-cancel">${defaults.cancelText}</button>
                        </div>
                    </div>
                </div>
            `);

            $('body').append($overlay);

            // Confirm click
            $overlay.find('#cosy-sweet-ok').on('click', function () {
                $overlay.fadeOut(150, function () { $overlay.remove(); });
                defaults.onConfirm();
            });

            // Cancel / overlay click
            $overlay.find('#cosy-sweet-cancel').on('click', function () {
                $overlay.fadeOut(150, function () { $overlay.remove(); });
            });
            $overlay.on('click', function (e) {
                if ($(e.target).is('#cosy-sweet-overlay')) {
                    $overlay.fadeOut(150, function () { $overlay.remove(); });
                }
            });
        },

        /**
         * prompt
         * Shows a prompt dialog matching the exact cosy-sweet-dialog design with a textarea input.
         * @param {object} opts - { title, message, placeholder, confirmText, cancelText, type, onConfirm }
         */
        prompt: function (opts) {
            const defaults = {
                title:       opts.title       || 'Reject Media',
                message:     opts.message     || 'Please enter a reason:',
                placeholder: opts.placeholder || 'Type rejection reason here...',
                confirmText: opts.confirmText || 'Reject & Send Email',
                cancelText:  opts.cancelText  || 'Cancel',
                type:        opts.type        || 'danger',
                onConfirm:   opts.onConfirm   || function () {}
            };

            const iconMap = {
                warning: 'fa-solid fa-triangle-exclamation',
                danger:  'fa-solid fa-trash-can',
                info:    'fa-solid fa-circle-info',
                success: 'fa-solid fa-circle-check'
            };
            const iconClass  = iconMap[defaults.type] || iconMap.danger;

            const $overlay = $(`
                <div id="cosy-sweet-overlay">
                    <div id="cosy-sweet-dialog" style="max-width: 460px;">
                        <div class="cosy-sweet-icon ${defaults.type}">
                            <i class="${iconClass}"></i>
                        </div>
                        <p class="cosy-sweet-title">${defaults.title}</p>
                        <p class="cosy-sweet-message" style="margin-bottom: 12px;">${defaults.message}</p>
                        <div style="margin-bottom: 18px;">
                            <textarea id="cosy-sweet-input" class="cosy-sweet-textarea" placeholder="${defaults.placeholder}" rows="3" style="width: 100%; border: 1px solid #e2e8f0; border-radius: 14px; padding: 12px 14px; font-size: 14px; outline: none; font-family: inherit; resize: vertical; box-shadow: inset 0 1px 3px rgba(0,0,0,0.03);"></textarea>
                            <span id="cosy-sweet-error" style="display: none; color: #ef4444; font-size: 12px; margin-top: 5px; text-align: left; font-weight: 600;">Please enter a reason before proceeding.</span>
                        </div>
                        <div class="cosy-sweet-actions">
                            <button class="cosy-sweet-btn cosy-sweet-btn-confirm" id="cosy-sweet-ok">${defaults.confirmText}</button>
                            <button class="cosy-sweet-btn cosy-sweet-btn-cancel" id="cosy-sweet-cancel">${defaults.cancelText}</button>
                        </div>
                    </div>
                </div>
            `);

            $('body').append($overlay);
            setTimeout(function () {
                $overlay.find('#cosy-sweet-input').focus();
            }, 100);

            // Confirm click
            $overlay.find('#cosy-sweet-ok').on('click', function () {
                const val = $overlay.find('#cosy-sweet-input').val().trim();
                if (!val) {
                    $overlay.find('#cosy-sweet-error').slideDown(150);
                    $overlay.find('#cosy-sweet-input').css('border-color', '#ef4444').focus();
                    return;
                }
                $overlay.fadeOut(150, function () { $overlay.remove(); });
                defaults.onConfirm(val);
            });

            // Cancel click
            $overlay.find('#cosy-sweet-cancel').on('click', function () {
                $overlay.fadeOut(150, function () { $overlay.remove(); });
            });

            $overlay.on('click', function (e) {
                if ($(e.target).is('#cosy-sweet-overlay')) {
                    $overlay.fadeOut(150, function () { $overlay.remove(); });
                }
            });
        },

        /**
         * toast
         * Shows a premium slide-in toast notification.
         * @param {string} message
         * @param {string} type - success | danger | warning
         * @param {number} duration - ms before auto-hide (default 4000)
         */
        toast: function (message, type, duration) {
            type     = type     || 'success';
            duration = duration || 4000;

            if (!$('#cosy-sweet-toast-container').length) {
                $('body').append('<div id="cosy-sweet-toast-container"></div>');
            }

            const iconMap = {
                success: 'fa-solid fa-circle-check',
                danger:  'fa-solid fa-circle-xmark',
                warning: 'fa-solid fa-triangle-exclamation'
            };
            const iconClass = iconMap[type] || iconMap.success;

            const $toast = $(`
                <div class="cosy-sweet-toast ${type}">
                    <i class="cosy-sweet-toast-icon ${iconClass}"></i>
                    <span class="cosy-sweet-toast-text">${message}</span>
                </div>
            `);

            $('#cosy-sweet-toast-container').append($toast);

            setTimeout(function () {
                $toast.fadeOut(350, function () { $toast.remove(); });
            }, duration);
        }
    };

    // Expose CosyAlert globally for other admin scripts (e.g. users-admin.js)
    window.CosyAlert = CosyAlert;


    // =========================================================================
    // MODULE: CosyMediaAdmin
    // Handles approve, reject and delete actions for provider-submitted media content.
    // Uses Event Delegation so it works even on dynamically loaded rows.
    // =========================================================================
    const CosyMediaAdmin = {

        /**
         * init
         * Binds all event listeners for the media admin module.
         */
        init: function () {
            // Use event delegation on document to support dynamically rendered rows
            $(document).on('click', '.approve-media', this.handleApprove);
            $(document).on('click', '.reject-media', this.handleReject);

            // Select all checkboxes
            $(document).on('change', '#cosy-select-all-media', function () {
                const checked = $(this).prop('checked');
                $('.cosy-media-checkbox').prop('checked', checked).trigger('change');
            });

            // Individual checkbox change
            $(document).on('change', '.cosy-media-checkbox', function () {
                const checkedCount = $('.cosy-media-checkbox:checked').length;
                const totalCount = $('.cosy-media-checkbox').length;
                
                $('#cosy-select-all-media').prop('checked', checkedCount === totalCount && totalCount > 0);
                $('#cosy-media-btn-delete-selected').prop('disabled', checkedCount === 0);
            });

            // Bulk Delete Click Handler
            $(document).on('click', '#cosy-media-btn-delete-selected', this.handleBulkDelete);
        },

        /**
         * showAlert
         * Renders a custom premium alert in the .admin-succes container.
         *
         * @param {string} message - The message to display.
         * @param {string} type    - Alert type: 'success' or 'danger'.
         */
        showAlert: function (message, type) {
            const alertClass = type === 'success' ? 'cosy-admin-alert-success' : 'cosy-admin-alert-danger';
            const iconClass = type === 'success' ? 'fa-solid fa-circle-check' : 'fa-solid fa-circle-xmark';
            
            const $alert = $(`
                <div class="cosy-admin-alert ${alertClass}">
                    <span class="cosy-admin-alert-icon ${iconClass}"></span>
                    <span style="vertical-align: middle;">${message}</span>
                </div>
            `);
            
            $('.admin-succes').html($alert);
            
            // Auto fade out after 4 seconds
            setTimeout(function() {
                $alert.fadeOut(400, function() {
                    $(this).remove();
                });
            }, 4000);
        },

        /**
         * handleApprove
         * Fires an AJAX request to approve a provider's media upload.
         * On success, updates the status badge and removes the approve button.
         */
        handleApprove: function () {
            const row    = $(this).closest('tr');
            const $btn   = $(this);
            const userId = $btn.data('id');

            $.ajax({
                url: ajaxurl,
                type: 'POST',
                dataType: 'json',
                data: {
                    action: 'video_approve',
                    user_id: userId,
                    nonce: $('#cosy_media_nonce_field').val()
                },
                beforeSend: function () {
                    $btn.prop('disabled', true).text('Approving...');
                },
                success: function (res) {
                    if (res.success) {
                        // Update status badge in the table row immediately (7th child is Status column)
                        row.find('td:nth-child(7)').html('<span class="cosy-badge cosy-badge-approved">Approved</span>');
                        row.find('.approve-media').remove();
                        CosyMediaAdmin.showAlert(res.data.message || 'Video approved successfully!', 'success');
                    } else {
                        CosyMediaAdmin.showAlert(res.data.message || 'Error approving video.', 'danger');
                    }
                },
                complete: function () {
                    $btn.prop('disabled', false).text('Approve');
                }
            });
        },

        /**
         * handleReject
         * Prompts admin for rejection reason, then fires AJAX request to reject & delete provider's media.
         */
        handleReject: function () {
            const row    = $(this).closest('tr');
            const $btn   = $(this);
            const userId = $btn.data('id');

            CosyAlert.prompt({
                title:       'Reject Video?',
                message:     'Please enter the reason for rejecting this video (this will be sent to the provider via email):',
                placeholder: 'Type rejection reason here...',
                confirmText: 'Reject & Send Email',
                cancelText:  'Cancel',
                type:        'danger',
                onConfirm:   function (reasonText) {
                    CosyMediaAdmin.executeReject(userId, reasonText, row, $btn);
                }
            });
        },

        executeReject: function (userId, reason, row, $btn) {
            $.ajax({
                url: ajaxurl,
                type: 'POST',
                dataType: 'json',
                data: {
                    action: 'video_reject',
                    user_id: userId,
                    reason: reason,
                    nonce: $('#cosy_media_nonce_field').val()
                },
                beforeSend: function () {
                    $btn.prop('disabled', true).text('Rejecting...');
                },
                success: function (res) {
                    if (res.success) {
                        if (res.data && res.data.status === 'approved') {
                            // Replacement video rejected; existing approved video remains active
                            row.find('td:nth-child(7)').html('<span class="cosy-badge cosy-badge-approved">Approved</span>');
                            row.find('.approve-media').remove();
                            CosyMediaAdmin.showAlert(res.data.message || 'Replacement video rejected. Existing approved video remains active.', 'info');
                        } else {
                            // Video rejected
                            row.find('td:nth-child(2)').html('<span class="cosy-muted-empty-text">Rejected</span>');
                            row.find('td:nth-child(7)').html('<span class="cosy-badge cosy-badge-rejected">Rejected</span>');
                            row.find('td:nth-child(8)').html('<span class="cosy-muted-empty-text">No Action</span>');
                            CosyMediaAdmin.showAlert(res.data.message || 'Video rejected successfully!', 'danger');
                        }
                    } else {
                        CosyMediaAdmin.showAlert(res.data.message || 'Error rejecting video.', 'danger');
                    }
                },
                complete: function () {
                    $btn.prop('disabled', false).text('Reject');
                }
            });
        },

        /**
         * handleBulkDelete
         * Collects checked media IDs and sends an AJAX request to delete them.
         */
        handleBulkDelete: function () {
            const $btn = $(this);
            const selectedIds = [];
            $('.cosy-media-checkbox:checked').each(function() {
                selectedIds.push($(this).val());
            });

            if (selectedIds.length === 0) {
                return;
            }

            CosyAlert.confirm({
                title:       'Delete Selected Media?',
                message:     'You are about to permanently delete ' + selectedIds.length + ' media item(s) from the database and media library. This action cannot be undone.',
                confirmText: 'Yes, Delete',
                cancelText:  'Cancel',
                type:        'danger',
                onConfirm: function () { CosyMediaAdmin._doDelete($btn, selectedIds); }
            });
        },

        /**
         * _doDelete — internal helper called after confirmation.
         */
        _doDelete: function ($btn, selectedIds) {
            $.ajax({
                url: ajaxurl,
                type: 'POST',
                dataType: 'json',
                data: {
                    action: 'cosy_delete_media',
                    nonce: $('#cosy_media_nonce_field').val(),
                    media_ids: selectedIds
                },
                beforeSend: function () {
                    $btn.prop('disabled', true);
                    $btn.find('.cosy-btn-text').text('Deleting...');
                },
                success: function (res) {
                    if (res.success) {
                        let animationCompleted = 0;
                        selectedIds.forEach(function(id) {
                            const $checkbox = $(`.cosy-media-checkbox[value="${id}"]`);
                            $checkbox.closest('tr').fadeOut(400, function() {
                                $(this).remove();
                                animationCompleted++;

                                if (animationCompleted === selectedIds.length) {
                                    const remainingCount = $('.cosy-media-checkbox').length;
                                    if (remainingCount === 0) {
                                        $('.cosy-media-table tbody').html(`
                                            <tr>
                                                <td colspan="8" class="text-center py-4 text-muted" style="text-align: center; padding: 40px; color: #64748b;">
                                                    No media approvals found.
                                                </td>
                                            </tr>
                                        `);
                                    }
                                }
                            });
                        });

                        // Reset select all state
                        $('#cosy-select-all-media').prop('checked', false);
                        $btn.prop('disabled', true);
                        $btn.find('.cosy-btn-text').text('Delete');
                        CosyAlert.toast(res.data.message || 'Media deleted successfully.', 'success');
                    } else {
                        CosyAlert.toast(res.data.message || 'Error deleting media.', 'danger');
                        $btn.prop('disabled', false);
                        $btn.find('.cosy-btn-text').text('Delete');
                    }
                },
                error: function () {
                    CosyAlert.toast('An unexpected error occurred during media deletion.', 'danger');
                    $btn.prop('disabled', false);
                    $btn.find('.cosy-btn-text').text('Delete');
                }
            });
        }
    };

    // =========================================================================
    // MODULE: CosyOrdersAdmin
    // Handles the order details modal on the admin Orders page.
    // Reads booking data from HTML data-* attributes and populates modal fields.
    // =========================================================================
    const CosyOrdersAdmin = {

        /**
         * init
         * Binds all event listeners for the orders modal module.
         */
        init: function () {
            $(document).on('click', '.btn-view-admin-order-details', this.openModal);
            $(document).on('click', '.cosy-admin-modal-close, .cosy-admin-modal-close-btn', this.closeModal);

            // Close modal when clicking outside its bounds (on the dark overlay)
            $(window).on('click', function (event) {
                if ($(event.target).is('#cosyAdminOrderModal')) {
                    CosyOrdersAdmin.closeModal();
                }
            });

            // Select all top & bottom checkboxes
            $(document).on('change', '#cosy-select-all-orders, #cosy-select-all-orders-footer', function () {
                const checked = $(this).prop('checked');
                $('#cosy-select-all-orders, #cosy-select-all-orders-footer').prop('checked', checked);
                $('.cosy-order-checkbox').prop('checked', checked).trigger('change');
            });

            // Monitor row checkboxes to toggle Delete button state
            $(document).on('change', '.cosy-order-checkbox', function () {
                const checkedCount = $('.cosy-order-checkbox:checked').length;
                const totalCount = $('.cosy-order-checkbox').length;
                
                // Keep select all state in sync
                $('#cosy-select-all-orders, #cosy-select-all-orders-footer').prop('checked', checkedCount === totalCount && totalCount > 0);
                
                $('#cosy-btn-delete-selected').prop('disabled', checkedCount === 0);
            });

            // Bulk Delete Click Handler
            $(document).on('click', '#cosy-btn-delete-selected', this.handleBulkDelete);
        },

        /**
         * handleBulkDelete
         * Collects checked order IDs and sends an AJAX request to delete them.
         */
        handleBulkDelete: function () {
            const $btn = $(this);
            const selectedIds = [];
            $('.cosy-order-checkbox:checked').each(function() {
                selectedIds.push($(this).val());
            });

            if (selectedIds.length === 0) {
                return;
            }

            CosyAlert.confirm({
                title:       'Delete Selected Orders?',
                message:     'You are about to permanently delete ' + selectedIds.length + ' order(s). This action cannot be undone.',
                confirmText: 'Yes, Delete',
                cancelText:  'Cancel',
                type:        'danger',
                onConfirm: function () { CosyOrdersAdmin._doDelete($btn, selectedIds); }
            });
        },

        /**
         * _doDelete — internal helper called after confirmation.
         */
        _doDelete: function ($btn, selectedIds) {

            $.ajax({
                url: ajaxurl,
                type: 'POST',
                dataType: 'json',
                data: {
                    action: 'cosy_delete_orders',
                    nonce: $('#cosy_delete_orders_nonce_field').val(),
                    order_ids: selectedIds
                },
                beforeSend: function () {
                    $btn.prop('disabled', true);
                    $btn.find('.cosy-btn-text').text('Deleting...');
                },
                success: function (res) {
                    if (res.success) {
                        // Fade out and remove the deleted rows
                        let animationCompleted = 0;
                        selectedIds.forEach(function(id) {
                            const $checkbox = $(`.cosy-order-checkbox[value="${id}"]`);
                            $checkbox.closest('tr').fadeOut(400, function() {
                                $(this).remove();
                                animationCompleted++;

                                // Once all rows are removed, check count and show placeholder if empty
                                if (animationCompleted === selectedIds.length) {
                                    const remainingCount = $('.cosy-order-checkbox').length;
                                    const countSpan = $('.displaying-num');

                                    if (countSpan.length > 0) {
                                        countSpan.text(remainingCount + ' item(s)');
                                    }

                                    if (remainingCount === 0) {
                                        $('.cosy-orders-table tbody').html(`
                                            <tr>
                                                <td colspan="9" class="text-center" style="text-align: center; padding: 40px; color: #64748b;">
                                                    No orders found matching the filter criteria.
                                                </td>
                                            </tr>
                                        `);
                                    }
                                }
                            });
                        });

                        // Reset checkboxes and delete button state
                        $('#cosy-select-all-orders, #cosy-select-all-orders-footer').prop('checked', false);
                        $btn.prop('disabled', true);
                        $btn.find('.cosy-btn-text').text('Delete');
                        CosyAlert.toast(res.data.message || 'Orders deleted successfully.', 'success');
                    } else {
                        CosyAlert.toast(res.data.message || 'Error deleting orders.', 'danger');
                        $btn.prop('disabled', false);
                        $btn.find('.cosy-btn-text').text('Delete');
                    }
                },
                error: function () {
                    CosyAlert.toast('An unexpected error occurred during order deletion.', 'danger');
                    $btn.prop('disabled', false);
                    $btn.find('.cosy-btn-text').text('Delete');
                }
            });
        },

        /**
         * openModal
         * Reads data-* attributes from the clicked button and populates
         * all fields inside the order details modal, then fades it in.
         */
        openModal: function (e) {
            e.preventDefault();

            // Read all booking data from the HTML data attributes
            const id      = $(this).data('id');
            const customer = $(this).data('customer');
            const email   = $(this).data('customer-email');
            const provider = $(this).data('provider');
            const providerEmail = $(this).data('provider-email');
            const service  = $(this).data('service');
            const start   = $(this).data('start');
            const end     = $(this).data('end');
            const weekly  = $(this).data('weekly');
            const weeks   = $(this).data('weeks');
            const slots   = $(this).data('slots');
            const cost    = $(this).data('cost');
            const fee     = $(this).data('fee');
            const total   = $(this).data('total');
            const status  = $(this).data('status');
            const weekDays = $(this).data('week-days');
            const slotsTimeline = $(this).data('slots-timeline');
            const txnRef    = $(this).data('txn-ref') || 'N/A';
            const paymentId = $(this).data('payment-id') || 'N/A';
            const cardBrand = $(this).data('card-brand') || '';
            const cardLast4 = $(this).data('card-last4') || '';
            const authCode  = $(this).data('auth-code') || '';
            const lastEvent = $(this).data('last-event') || '';
            const paymentDate = $(this).data('payment-date') || 'N/A';
            const isGift = String($(this).data('is-gift') || '0');
            const recipientName = $(this).data('recipient-name') || '';
            const recipientEmail = $(this).data('recipient-email') || '';

            function formatCosyDate(dStr) {
                if (!dStr || dStr === 'N/A' || dStr === '-') return dStr || 'N/A';
                try {
                    let dObj;
                    if (/^\d{2}-\d{2}-\d{4}$/.test(dStr)) {
                        const parts = dStr.split('-');
                        dObj = new Date(parseInt(parts[2]), parseInt(parts[1]) - 1, parseInt(parts[0]));
                    } else if (/^\d{4}-\d{2}-\d{2}$/.test(dStr)) {
                        const parts = dStr.split('-');
                        dObj = new Date(parseInt(parts[0]), parseInt(parts[1]) - 1, parseInt(parts[2]));
                    } else {
                        dObj = new Date(dStr);
                    }
                    if (!isNaN(dObj.getTime())) {
                        const day = String(dObj.getDate()).padStart(2, '0');
                        const month = dObj.toLocaleDateString('en-GB', { month: 'short' });
                        const year = dObj.getFullYear();
                        return `${day} ${month} ${year}`;
                    }
                } catch (e) {}
                return dStr;
            }

            // Populate modal text fields
            if (isGift === '1' || (recipientEmail && String(recipientEmail).trim() !== '')) {
                $('#modalAdminOrderTitle').html('Order Details - #' + id + ' <span class="badge" style="background: #ffffff; color: #a44390; font-size: 0.78rem; font-weight: 700; vertical-align: middle; padding: 4px 12px; border-radius: 20px; box-shadow: 0 2px 6px rgba(0,0,0,0.18); margin-left: 10px; display: inline-block;">🎁 Gifted Order</span>');
                $('#modalAdminRecipientName').text(recipientName || 'Gift Recipient');
                $('#modalAdminRecipientEmail').text(recipientEmail || 'N/A');
                $('#modalAdminGiftCard').show();
            } else {
                $('#modalAdminOrderTitle').text('Order Details - #' + id);
                $('#modalAdminGiftCard').hide();
            }
            $('#modalAdminCustomerName').text(customer);
            $('#modalAdminCustomerEmail').text(email || 'N/A');
            $('#modalAdminProviderName').text(provider);
            $('#modalAdminProviderEmail').text(providerEmail || 'N/A');
            $('#modalAdminStartDate').text(formatCosyDate(start));
            $('#modalAdminWeeks').text(weeks + (parseInt(weeks) === 1 ? ' week' : ' weeks'));
            $('#modalAdminSlotsTimeline').html(slotsTimeline || 'N/A');
            const currencySymbol = (typeof cosyAdmin !== 'undefined' && cosyAdmin.currencySymbol) ? cosyAdmin.currencySymbol : '£';
            $('#modalAdminCost').text(currencySymbol + cost);
            $('#modalAdminFee').text(currencySymbol + fee);
            $('#modalAdminTotal').text(currencySymbol + total);

            // Populate WorldPay Payment details for Admin
            $('#modalAdminTxnRef').text(txnRef);
            $('#modalAdminPaymentId').text(paymentId);
            $('#modalAdminCardInfo').text(cardBrand ? (cardBrand.toUpperCase() + (cardLast4 ? ' ending in ' + cardLast4 : '')) : 'N/A');
            $('#modalAdminAuthEvent').text((authCode || 'N/A') + (lastEvent ? ' (' + lastEvent + ')' : ''));
            $('#modalAdminPaymentDate').text(paymentDate);

            // Apply colour-coded status badge consistent with WordPress admin styles
            CosyOrdersAdmin.applyStatusStyle(status);

            $('#cosyAdminOrderModal').css('display', 'flex').hide().fadeIn(150);
        },

        /**
         * closeModal
         * Hides the order details modal with a smooth fade-out animation.
         */
        closeModal: function () {
            $('#cosyAdminOrderModal').fadeOut(120);
        },

        /**
         * applyStatusStyle
         * Sets the background, text, and border colour of the status indicator
         * inside the modal based on the order's current status value.
         *
         * @param {string} status - The booking status string (e.g. 'completed', 'cancelled', 'pending').
         */
        applyStatusStyle: function (status) {
            let bg, color, border;

            if (status === 'completed' || status === 'confirmed') {
                bg = '#dcfce7'; color = '#166534'; border = '#bbf7d0';
            } else if (status === 'cancelled') {
                bg = '#fee2e2'; color = '#991b1b'; border = '#fecaca';
            } else {
                // Default: pending
                bg = '#fef9c3'; color = '#854d0e'; border = '#fef08a';
            }

            $('#modalAdminStatusBg').css({ 'background-color': bg, 'color': color, 'border-color': border });
            $('#modalAdminStatusText').text(status.toUpperCase());
        }
    };

    // =========================================================================
    // MODULE: CosyLogsAdmin
    // Handles toggles for logs per page and log viewer actions.
    // =========================================================================
    const CosyLogsAdmin = {
        init: function () {
            // Page Logging Toggle event
            $(document).on('change', '.cosy-page-log-toggle', function () {
                CosyLogsAdmin.handlePageToggle.call(this);
            });
            
            // Clear logs event
            $(document).on('click', '#cosy-btn-clear-logs', function (e) {
                e.preventDefault();
                CosyLogsAdmin.handleClearLogs.call(this);
            });
        },

        handlePageToggle: function () {
            const $checkbox = $(this);
            const pageName = $checkbox.data('page');
            const nonce = $checkbox.data('nonce');
            const isChecked = $checkbox.is(':checked');
            const status = isChecked ? 1 : 0;
            const container = $checkbox.closest('.cosy-page-logger-toggle-container');
            const $spinner = container.find('.cosy-log-toggle-spinner');
            const $lbl = container.find('.cosy-log-status-lbl');

            $.ajax({
                url: ajaxurl,
                type: 'POST',
                dataType: 'json',
                data: {
                    action: 'cosy_toggle_page_logging',
                    page_name: pageName,
                    status: status,
                    nonce: nonce
                },
                beforeSend: function () {
                    $spinner.css('display', 'inline-block');
                    $checkbox.prop('disabled', true);
                },
                success: function (res) {
                    if (res.success) {
                        if (isChecked) {
                            $lbl.text('Active').css('color', '#10b981');
                        } else {
                            $lbl.text('Paused').css('color', '#64748b');
                        }
                        CosyAlert.toast(res.data.message || 'Logging setting updated.', 'success', 2500);
                    } else {
                        CosyAlert.toast(res.data.message || 'Error updating logging settings.', 'danger');
                        $checkbox.prop('checked', !isChecked); // revert checkbox state
                    }
                },
                error: function () {
                    CosyAlert.toast('Failed to update logging settings.', 'danger');
                    $checkbox.prop('checked', !isChecked); // revert checkbox state
                },
                complete: function () {
                    $spinner.hide();
                    $checkbox.prop('disabled', false);
                }
            });
        },

        handleClearLogs: function () {
            const $btn = $(this);
            const nonce = $btn.data('nonce');

            CosyAlert.confirm({
                title:       'Clear All Activity Logs?',
                message:     'All recorded activity logs will be permanently deleted. This action cannot be undone.',
                confirmText: 'Yes, Clear All',
                cancelText:  'Cancel',
                type:        'danger',
                onConfirm: function () {
                    $.ajax({
                        url: ajaxurl,
                        type: 'POST',
                        dataType: 'json',
                        data: {
                            action: 'cosy_clear_activity_logs',
                            nonce: nonce
                        },
                        beforeSend: function () {
                            $btn.prop('disabled', true).html('<i class="fa-solid fa-spinner fa-spin"></i> Clearing...');
                        },
                        success: function (res) {
                            if (res.success) {
                                CosyAlert.toast(res.data.message || 'All logs cleared successfully.', 'success');
                                setTimeout(function () { location.reload(); }, 1200);
                            } else {
                                CosyAlert.toast(res.data.message || 'Error clearing logs.', 'danger');
                                $btn.prop('disabled', false).html('<i class="fa-solid fa-trash-can"></i> Clear All Logs');
                            }
                        },
                        error: function () {
                            CosyAlert.toast('Failed to clear logs. Please try again.', 'danger');
                            $btn.prop('disabled', false).html('<i class="fa-solid fa-trash-can"></i> Clear All Logs');
                        }
                    });
                }
            });
        }
    };

    // =========================================================================
    // MODULE: CosyReviewsAdmin
    // Handles approve, reject and delete actions for provider reviews.
    // =========================================================================
    const CosyReviewsAdmin = {
        init: function () {
            // Select all checkboxes
            $(document).on('change', '#cosy-select-all-reviews, #cosy-select-all-reviews-footer', function () {
                const checked = $(this).prop('checked');
                $('.cosy-review-checkbox').prop('checked', checked);
                $('#cosy-select-all-reviews, #cosy-select-all-reviews-footer').prop('checked', checked);
                $('#cosy-reviews-btn-delete-selected').prop('disabled', $('.cosy-review-checkbox:checked').length === 0);
            });

            $(document).on('change', '.cosy-review-checkbox', function () {
                const checkedCount = $('.cosy-review-checkbox:checked').length;
                const totalCount = $('.cosy-review-checkbox').length;
                $('#cosy-select-all-reviews, #cosy-select-all-reviews-footer').prop('checked', checkedCount === totalCount && totalCount > 0);
                $('#cosy-reviews-btn-delete-selected').prop('disabled', checkedCount === 0);
            });

            // Handlers
            $(document).on('click', '.btn-approve-review', this.handleApprove);
            $(document).on('click', '.btn-reject-review', this.handleReject);
            $(document).on('click', '.btn-delete-review', this.handleDelete);
            $(document).on('click', '#cosy-reviews-btn-delete-selected', this.handleBulkDelete);
        },

        handleApprove: function () {
            const reviewId = $(this).data('id');
            const $row = $('#review-row-' + reviewId);
            const $actionCell = $row.find('td').last();
            
            CosyAlert.confirm({
                title: 'Approve Review?',
                message: 'This review will be published on the parent profile page and an email notification will be sent to the provider.',
                confirmText: 'Yes, Approve',
                cancelText: 'Cancel',
                type: 'info',
                onConfirm: function () {
                    const originalHtml = $actionCell.html();
                    $actionCell.html('<i class="fas fa-circle-notch fa-spin" style="color: #22c55e; font-size: 18px; margin: 4px;"></i>');

                    const adminNonce = (typeof cosyAdmin !== 'undefined' && cosyAdmin.nonce) ? cosyAdmin.nonce : '';
                    $.post(ajaxurl, { action: 'cosy_admin_approve_review', review_id: reviewId, nonce: adminNonce }, function (res) {
                        if (res.success) {
                            CosyAlert.toast(res.data.message || 'Review approved successfully.', 'success');
                            setTimeout(function () { location.reload(); }, 1000);
                        } else {
                            $actionCell.html(originalHtml);
                            CosyAlert.toast(res.data.message || 'Error approving review.', 'danger');
                        }
                    });
                }
            });
        },

        handleReject: function () {
            const reviewId = $(this).data('id');
            const $row = $('#review-row-' + reviewId);
            const $actionCell = $row.find('td').last();

            CosyAlert.confirm({
                title: 'Reject Review?',
                message: 'This review will be marked as rejected.',
                confirmText: 'Yes, Reject',
                cancelText: 'Cancel',
                type: 'warning',
                onConfirm: function () {
                    const originalHtml = $actionCell.html();
                    $actionCell.html('<i class="fas fa-circle-notch fa-spin" style="color: #eab308; font-size: 18px; margin: 4px;"></i>');

                    const adminNonce = (typeof cosyAdmin !== 'undefined' && cosyAdmin.nonce) ? cosyAdmin.nonce : '';
                    $.post(ajaxurl, { action: 'cosy_admin_reject_review', review_id: reviewId, nonce: adminNonce }, function (res) {
                        if (res.success) {
                            CosyAlert.toast(res.data.message || 'Review rejected.', 'warning');
                            setTimeout(function () { location.reload(); }, 1000);
                        } else {
                            $actionCell.html(originalHtml);
                            CosyAlert.toast(res.data.message || 'Error rejecting review.', 'danger');
                        }
                    });
                }
            });
        },

        handleDelete: function () {
            const reviewId = $(this).data('id');
            const $row = $('#review-row-' + reviewId);
            const $actionCell = $row.find('td').last();

            CosyAlert.confirm({
                title: 'Delete Review?',
                message: 'Are you sure you want to delete this review? An audit log notification will be sent to the provider dashboard.',
                confirmText: 'Yes, Delete',
                cancelText: 'Cancel',
                type: 'danger',
                onConfirm: function () {
                    const originalHtml = $actionCell.html();
                    $actionCell.html('<i class="fas fa-circle-notch fa-spin" style="color: #ef4444; font-size: 18px; margin: 4px;"></i>');

                    const adminNonce = (typeof cosyAdmin !== 'undefined' && cosyAdmin.nonce) ? cosyAdmin.nonce : '';
                    $.post(ajaxurl, { action: 'cosy_admin_delete_review', review_id: reviewId, nonce: adminNonce }, function (res) {
                        if (res.success) {
                            $row.fadeOut(300, function () { $(this).remove(); });
                            CosyAlert.toast(res.data.message || 'Review deleted successfully.', 'success');
                        } else {
                            $actionCell.html(originalHtml);
                            CosyAlert.toast(res.data.message || 'Error deleting review.', 'danger');
                        }
                    });
                }
            });
        },

        handleBulkDelete: function () {
            const selectedIds = [];
            $('.cosy-review-checkbox:checked').each(function () {
                selectedIds.push($(this).val());
            });
            if (selectedIds.length === 0) return;

            CosyAlert.confirm({
                title: 'Delete Selected Reviews?',
                message: 'Are you sure you want to delete ' + selectedIds.length + ' selected review(s)? An audit log notification will be recorded.',
                confirmText: 'Yes, Delete All',
                cancelText: 'Cancel',
                type: 'danger',
                onConfirm: function () {
                    let completed = 0;
                    const adminNonce = (typeof cosyAdmin !== 'undefined' && cosyAdmin.nonce) ? cosyAdmin.nonce : '';
                    selectedIds.forEach(function (id) {
                        $.post(ajaxurl, { action: 'cosy_admin_delete_review', review_id: id, nonce: adminNonce }, function (res) {
                            completed++;
                            if (res.success) {
                                $('#review-row-' + id).fadeOut(300, function () { $(this).remove(); });
                            }
                            if (completed === selectedIds.length) {
                                $('#cosy-reviews-btn-delete-selected').prop('disabled', true);
                                $('#cosy-select-all-reviews, #cosy-select-all-reviews-footer').prop('checked', false);
                                CosyAlert.toast('Selected reviews deleted successfully.', 'success');
                            }
                        });
                    });
                }
            });
        }
    };

    // =========================================================================
    // MODULE: CosySettingsAdmin
    // Handles media uploader, AI re-indexing, and tab persistence for Global Settings page.
    // =========================================================================
    const CosySettingsAdmin = {
        init: function () {
            this.bindEvents();
            this.restoreTabState();
        },

        bindEvents: function () {
            // Media Image Selector Handler
            $(document).on('click', '.cosy-media-select-btn', function (e) {
                e.preventDefault();
                const btn = $(this);
                const targetInput = $(btn.data('target'));
                const previewDiv = $(btn.data('preview'));

                if (typeof wp === 'undefined' || !wp.media) {
                    return;
                }

                const mediaFrame = wp.media({
                    title: 'Select or Upload Page Image',
                    button: { text: 'Use This Image' },
                    multiple: false
                });

                mediaFrame.on('select', function () {
                    const attachment = mediaFrame.state().get('selection').first().toJSON();
                    targetInput.val(attachment.url);
                    if (previewDiv.length) {
                        previewDiv.removeClass('d-none').find('img').attr('src', attachment.url);
                    }
                });

                mediaFrame.open();
            });

            // AI Re-index All Profiles Handler
            $(document).on('click', '#cosy-reindex-ai-btn', function () {
                const btn = $(this);
                const status = $('#cosy-reindex-status');

                btn.prop('disabled', true).html('<i class="fa-solid fa-spinner fa-spin me-1"></i> Indexing...');
                if (status.length) {
                    status.attr('class', 'mt-2 small text-info').text('Connecting to AI API and generating profile vectors...');
                }

                $.post(ajaxurl, { action: 'cosy_ai_reindex' }, function (res) {
                    btn.prop('disabled', false).html('<i class="fa-solid fa-arrows-rotate me-1"></i> Re-index All Profiles');
                    if (res.success) {
                        if (status.length) {
                            status.attr('class', 'mt-2 small text-success').text('✅ ' + res.data.message);
                        }
                        CosyAlert.toast(res.data.message || 'AI Profiles re-indexed successfully.', 'success');
                    } else {
                        if (status.length) {
                            status.attr('class', 'mt-2 small text-danger').text('❌ Error: ' + (res.data ? res.data.message : 'Indexing failed.'));
                        }
                        CosyAlert.toast(res.data ? res.data.message : 'AI Indexing failed.', 'danger');
                    }
                }).fail(function () {
                    btn.prop('disabled', false).html('<i class="fa-solid fa-arrows-rotate me-1"></i> Re-index All Profiles');
                    if (status.length) {
                        status.attr('class', 'mt-2 small text-danger').text('❌ Request failed. Please check network/API key.');
                    }
                    CosyAlert.toast('Request failed. Please check network/API key.', 'danger');
                });
            });

            // WorldPay Test vs Live Credentials Toggle Switcher
            $(document).on('change', '#cosy_worldpay_test_mode', function () {
                const isChecked = $(this).is(':checked');
                const testFields = $('#cosy_worldpay_test_fields');
                const liveFields = $('#cosy_worldpay_live_fields');
                const label = $('#cosy_worldpay_mode_label');
                const testCharge = $('#cosy_worldpay_test_charge');
                const liveCharge = $('#cosy_worldpay_live_charge');

                if (isChecked) {
                    liveFields.stop(true, true).slideUp(200, function () {
                        testFields.stop(true, true).slideDown(250);
                    });
                    testCharge.prop('disabled', false).val(liveCharge.val() || testCharge.val());
                    liveCharge.prop('disabled', true);
                    if (label.length) {
                        label.text('Sandbox / Test Mode (ON)');
                    }
                } else {
                    testFields.stop(true, true).slideUp(200, function () {
                        liveFields.stop(true, true).slideDown(250);
                    });
                    liveCharge.prop('disabled', false).val(testCharge.val() || liveCharge.val());
                    testCharge.prop('disabled', true);
                    if (label.length) {
                        label.text('Sandbox / Test Mode (OFF - Live)');
                    }
                }
            });

            // Synchronize Transaction Charge inputs between modes
            $(document).on('input', '.cosy-charge-sync', function () {
                $('.cosy-charge-sync').val($(this).val());
            });

            // Track tab clicks and persist selection
            $(document).on('shown.bs.tab', '#v-pills-tab button[data-bs-toggle="pill"]', function (e) {
                const targetId = $(e.target).attr('data-bs-target').replace('#v-pills-', '');
                localStorage.setItem('cosy_active_settings_tab', targetId);
                if (history.pushState) {
                    history.pushState(null, null, '#v-pills-' + targetId);
                } else {
                    window.location.hash = '#v-pills-' + targetId;
                }
            });

            // Save active tab on form submit
            $(document).on('submit', '.cosy-settings-wrap form', function () {
                const activeBtn = $('#v-pills-tab button.active');
                if (activeBtn.length) {
                    const targetId = activeBtn.attr('data-bs-target').replace('#v-pills-', '');
                    localStorage.setItem('cosy_active_settings_tab', targetId);
                }
            });

            const toggleSecretInput = function (inputSelector, iconSelector) {
                const secretInput = $(inputSelector);
                const eyeIcon = $(iconSelector);
                if (!secretInput.length) return;

                const show = secretInput.attr('type') === 'password';
                secretInput.attr('type', show ? 'text' : 'password');
                eyeIcon.toggleClass('fa-eye', !show).toggleClass('fa-eye-slash', show);
            };

            const dispatchTestAction = function (cfg) {
                const btn = $(cfg.btnSelector);
                const recipient = $.trim($(cfg.inputSelector).val());
                const resultBox = $(cfg.resultSelector);
                const btnText = $(cfg.btnTextSelector);

                if (!recipient) {
                    resultBox.show().attr('class', 'alert alert-danger p-2 small').text(cfg.emptyMessage);
                    return;
                }

                btn.prop('disabled', true);
                btnText.text('Sending...');
                resultBox.hide();

                const ajaxUrl = (window.cosyAdmin && window.cosyAdmin.ajaxUrl) ? window.cosyAdmin.ajaxUrl : (window.ajaxurl || 'admin-ajax.php');
                const payload = { action: cfg.action, security: cfg.nonce };
                payload[cfg.payloadKey] = recipient;

                $.post(ajaxUrl, payload).done(function (res) {
                    btn.prop('disabled', false);
                    btnText.text(cfg.defaultBtnText);
                    resultBox.show();
                    if (res && res.success) {
                        resultBox.attr('class', 'alert alert-success p-2 small').text((res.data && res.data.message) ? res.data.message : cfg.successFallback);
                    } else {
                        resultBox.attr('class', 'alert alert-danger p-2 small').text((res && res.data && res.data.message) ? res.data.message : cfg.failFallback);
                    }
                }).fail(function () {
                    btn.prop('disabled', false);
                    btnText.text(cfg.defaultBtnText);
                    resultBox.show().attr('class', 'alert alert-danger p-2 small').text(cfg.networkError);
                });
            };

            // Toggle SMTP Password & Twilio Auth Token Visibility
            $(document).on('click', '#btn-toggle-smtp-pass', function () {
                toggleSecretInput('#cosy_smtp_pass', '#eye-smtp-pass');
            });
            $(document).on('click', '#btn-toggle-twilio-token', function () {
                toggleSecretInput('#cosy_twilio_auth_token', '#eye-twilio-token');
            });

            // Dispatch Test SMTP Email
            $(document).on('click', '#btn-send-smtp-test', function () {
                dispatchTestAction({
                    btnSelector: '#btn-send-smtp-test',
                    inputSelector: '#cosy_test_smtp_recipient',
                    resultSelector: '#smtp-test-result',
                    btnTextSelector: '#btn-test-text',
                    action: 'cosy_test_smtp_email',
                    nonce: (window.cosyAdmin && window.cosyAdmin.testSmtpNonce) ? window.cosyAdmin.testSmtpNonce : '',
                    payloadKey: 'test_email',
                    emptyMessage: 'Please enter an email address.',
                    defaultBtnText: 'Send Test Email',
                    successFallback: 'Test email sent successfully!',
                    failFallback: 'Failed to send test email.',
                    networkError: 'Network or server error while sending test email.'
                });
            });

            // Dispatch Test Twilio SMS
            $(document).on('click', '#btn-send-sms-test', function () {
                dispatchTestAction({
                    btnSelector: '#btn-send-sms-test',
                    inputSelector: '#cosy_test_sms_recipient',
                    resultSelector: '#sms-test-result',
                    btnTextSelector: '#btn-test-sms-text',
                    action: 'cosy_test_twilio_sms',
                    nonce: (window.cosyAdmin && window.cosyAdmin.testSmsNonce) ? window.cosyAdmin.testSmsNonce : '',
                    payloadKey: 'test_phone',
                    emptyMessage: 'Please enter a valid mobile phone number.',
                    defaultBtnText: 'Send Test SMS',
                    successFallback: 'Test SMS sent successfully!',
                    failFallback: 'Failed to send test SMS.',
                    networkError: 'Network or server error while sending test SMS.'
                });
            });
        },

        restoreTabState: function () {
            const urlParams = new URLSearchParams(window.location.search);
            const urlTab = urlParams.get('tab');
            const hashTab = window.location.hash ? window.location.hash.replace('#', '') : '';
            const savedTab = localStorage.getItem('cosy_active_settings_tab');

            const initialTab = urlTab || hashTab || savedTab;
            if (!initialTab) return;

            const cleanId = initialTab.replace('#', '').replace('v-pills-', '').replace('-tab', '');
            const targetBtn = document.querySelector('#v-pills-' + cleanId + '-tab');
            if (targetBtn) {
                if (typeof bootstrap !== 'undefined' && bootstrap.Tab) {
                    const tabObj = bootstrap.Tab.getOrCreateInstance(targetBtn);
                    if (tabObj) tabObj.show();
                } else {
                    targetBtn.click();
                }
            }
        }
    };

    // =========================================================================
    // MODULE: CosyDocAdmin
    // Handles tab switching and snippet copying on Documentation view.
    // =========================================================================
    const CosyDocAdmin = {
        init: function () {
            this.bindEvents();
        },

        bindEvents: function () {
            $(document).on('click', '.cdoc-nav-link', function (e) {
                e.preventDefault();
                $('.cdoc-nav-link').removeClass('active');
                $('.cdoc-pane').removeClass('active');
                $(this).addClass('active');
                const targetId = $(this).attr('data-tab');
                $('#cdoc-' + targetId).addClass('active');
            });

            window.cdocCopy = function (text) {
                if (navigator.clipboard) {
                    navigator.clipboard.writeText(text).then(function () {
                        const $toast = $('#cdocToast');
                        $toast.fadeIn(150);
                        setTimeout(function () {
                            $toast.fadeOut(200);
                        }, 2200);
                    });
                }
            };
        }
    };

    // =========================================================================
    // MODULE: CosyProviderVerificationAdmin
    // Handles provider verification dropdown changes in WP Admin -> Users table.
    // =========================================================================
    const CosyProviderVerificationAdmin = {
        init: function () {
            this.bindEvents();
        },

        bindEvents: function () {
            $(document).on('change', '.cosy-verify-dropdown', function () {
                const select = $(this);
                const userId = select.data('user-id');
                const status = select.val();
                const spinner = select.next('.spinner');

                select.prop('disabled', true);
                spinner.addClass('is-active');

                const adminNonce = (typeof cosyAdmin !== 'undefined' && cosyAdmin.nonce) ? cosyAdmin.nonce : '';

                $.post(ajaxurl, {
                    action: 'cosy_update_provider_status',
                    security: adminNonce,
                    nonce: adminNonce,
                    user_id: userId,
                    status: status
                }, function (response) {
                    select.prop('disabled', false);
                    spinner.removeClass('is-active');

                    if (response.success) {
                        const originalColor = select.css('border-color');
                        select.css('border-color', '#46b450');
                        setTimeout(function () {
                            select.css('border-color', originalColor);
                        }, 1500);

                        const alertType = (status === 'active') ? 'success' : 'warning';
                        const msg = (typeof response.data === 'string' ? response.data : (response.data && response.data.message ? response.data.message : '')) || (status === 'active' ? 'Provider status set to Active.' : 'Provider status set to Deactive.');
                        CosyAlert.toast(msg, alertType);
                    } else {
                        const errMsg = (typeof response.data === 'string' ? response.data : (response.data && response.data.message ? response.data.message : 'Failed to update status.'));
                        CosyAlert.toast(errMsg, 'danger');
                    }
                }).fail(function () {
                    select.prop('disabled', false);
                    spinner.removeClass('is-active');
                    CosyAlert.toast('Failed to update status.', 'danger');
                });
            });
        }
    };

    // =========================================================================
    // BOOT: Initialize all admin modules
    // =========================================================================
    CosyMediaAdmin.init();
    CosyOrdersAdmin.init();
    CosyLogsAdmin.init();
    CosyReviewsAdmin.init();
    CosySettingsAdmin.init();
    CosyDocAdmin.init();
    CosyProviderVerificationAdmin.init();

});