import React, { useState } from 'react';
import { fireEvent, render, screen } from '@testing-library/react';
import { ThemeProvider } from 'styled-components';
import themes from 'themes/index';
import RequestPicker from './index';

const requests = [
  { uid: 'login', name: 'Login', folderPath: 'Auth' },
  { uid: 'me', name: 'Me', folderPath: 'Auth' },
  { uid: 'health', name: 'Health' }
];

// The real MenuDropdown: ticking keeps it open; it closes only on a click outside.
const Harness = () => {
  const [chosen, setChosen] = useState([]);
  return (
    <ThemeProvider theme={themes.light}>
      <div data-testid="outside">outside</div>
      <RequestPicker label="Setup" testId="setup" requests={requests} chosenUids={chosen} rootLabel="Shop" onChange={setChosen} />
      <div data-testid="chosen">{chosen.join(',')}</div>
    </ThemeProvider>
  );
};

describe('RequestPicker', () => {
  it('stays open while ticking several requests and closes on a click outside', () => {
    render(<Harness />);
    fireEvent.click(screen.getByTestId('setup-trigger'));
    fireEvent.click(screen.getByTestId('setup-me'));
    expect(screen.getByTestId('setup-login')).toBeInTheDocument();
    fireEvent.click(screen.getByTestId('setup-login'));
    expect(screen.getByTestId('chosen')).toHaveTextContent('me,login');
    expect(screen.getByTestId('setup-trigger')).toHaveTextContent('Setup (2)');
    // Folder headings, and search narrows the list.
    expect(screen.getByText('Auth')).toBeInTheDocument();
    fireEvent.change(screen.getByTestId('setup-search'), { target: { value: 'heal' } });
    expect(screen.queryByTestId('setup-login')).not.toBeInTheDocument();
    expect(screen.getByTestId('setup-health')).toBeInTheDocument();
    fireEvent.mouseDown(screen.getByTestId('outside'));
    fireEvent.click(screen.getByTestId('outside'));
    expect(screen.queryByTestId('setup-search')).not.toBeInTheDocument();
  });
});
