#!/usr/bin/env node
import React from 'react';
import { render } from 'ink';
import App from './App.js';
import { load } from './store.js';

const state = load();
render(<App initialState={state} />);
