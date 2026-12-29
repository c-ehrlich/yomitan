/*
 * Copyright (C) 2026  Yomitan Authors
 *
 * This program is free software: you can redistribute it and/or modify
 * it under the terms of the GNU General Public License as published by
 * the Free Software Foundation, either version 3 of the License, or
 * (at your option) any later version.
 *
 * This program is distributed in the hope that it will be useful,
 * but WITHOUT ANY WARRANTY; without even the implied warranty of
 * MERCHANTABILITY or FITNESS FOR A PARTICULAR PURPOSE.  See the
 * GNU General Public License for more details.
 *
 * You should have received a copy of the GNU General Public License
 * along with this program.  If not, see <https://www.gnu.org/licenses/>.
 */


import {log} from '../core/log.js';

const STORAGE_KEY_PREFIX = 'lookupCount:';

/**
 * Adds a button to each term entry showing how many times the user has counted that term.
 * Counts only change when the button is clicked.
 * The button shows the count, or a plus sign when the count is zero or the button is hovered.
 */
export class DisplayLookupCounter {
    /**
     * @param {import('./display.js').Display} display
     */
    constructor(display) {
        /** @type {import('./display.js').Display} */
        this._display = display;
        /** @type {Promise<void>} */
        this._writeQueue = Promise.resolve();
    }

    /** */
    prepare() {
        this._display.on('contentUpdateEntry', this._onContentUpdateEntry.bind(this));
        chrome.storage.onChanged.addListener(this._onStorageChanged.bind(this));
    }

    // Private

    /**
     * @param {import('display').EventArgument<'contentUpdateEntry'>} details
     */
    _onContentUpdateEntry({dictionaryEntry, element}) {
        if (dictionaryEntry.type !== 'term') { return; }
        const actions = element.querySelector('.actions');
        if (actions === null) { return; }

        const {term, reading} = dictionaryEntry.headwords[0];
        const key = `${STORAGE_KEY_PREFIX}${term}:${reading}`;

        const button = document.createElement('button');
        button.type = 'button';
        button.className = 'action-button lookup-counter-button';
        button.dataset.lookupCountKey = key;

        const pill = document.createElement('span');
        pill.className = 'lookup-counter-pill';
        const countLabel = document.createElement('span');
        countLabel.className = 'lookup-counter-count';
        const plusLabel = document.createElement('span');
        plusLabel.className = 'lookup-counter-plus';
        plusLabel.textContent = '+';
        pill.append(countLabel, plusLabel);
        button.append(pill);

        this._setCount(button, 0);
        button.addEventListener('click', () => {
            // Show the new count instead of the plus sign until the pointer leaves
            button.dataset.clicked = 'true';
            this._increment(key);
        });
        button.addEventListener('pointerleave', () => { delete button.dataset.clicked; });
        actions.prepend(button);

        void this._loadCount(button, key);
    }

    /**
     * Keeps every visible button for a term in sync, including those in other popups and tabs.
     * @param {{[key: string]: chrome.storage.StorageChange}} changes
     * @param {string} areaName
     */
    _onStorageChanged(changes, areaName) {
        if (areaName !== 'local') { return; }
        for (const button of /** @type {NodeListOf<HTMLButtonElement>} */ (document.querySelectorAll('.lookup-counter-button'))) {
            const {lookupCountKey} = button.dataset;
            if (typeof lookupCountKey === 'undefined' || !Object.hasOwn(changes, lookupCountKey)) { continue; }
            this._setCount(button, this._toCount(changes[lookupCountKey].newValue));
        }
    }

    /**
     * Writes are queued so that rapid clicks are all counted.
     * @param {string} key
     */
    _increment(key) {
        this._writeQueue = this._writeQueue.then(async () => {
            try {
                await chrome.storage.local.set({[key]: await this._getCount(key) + 1});
            } catch (e) {
                log.error(e);
            }
        });
    }

    /**
     * @param {HTMLButtonElement} button
     * @param {string} key
     */
    async _loadCount(button, key) {
        try {
            this._setCount(button, await this._getCount(key));
        } catch (e) {
            log.error(e);
        }
    }

    /**
     * @param {string} key
     * @returns {Promise<number>}
     */
    async _getCount(key) {
        const result = await chrome.storage.local.get([key]);
        return this._toCount(result[key]);
    }

    /**
     * @param {unknown} value
     * @returns {number}
     */
    _toCount(value) {
        return typeof value === 'number' ? value : 0;
    }

    /**
     * @param {HTMLButtonElement} button
     * @param {number} count
     */
    _setCount(button, count) {
        const countLabel = button.querySelector('.lookup-counter-count');
        if (countLabel !== null) { countLabel.textContent = `${count}×`; }
        button.dataset.count = `${count}`;
        const title = `Looked up ${count} ${count === 1 ? 'time' : 'times'} (click to add one)`;
        button.title = title;
        button.setAttribute('aria-label', title);
    }
}
