% Lac operon S-curve. Same zero-glucose model as lac_gillespie.m.

% Parameters
alpha = 100;
rho = 167.1;  % Repression factor (> 1). Try 70, 100 or 250.
show_3D = true;  % Set false for just the 2D figure.
T_slice = 10;  % External TMG (micromolar) for the 3D plane.

% Steady states
% beta^2*LacY^2*(LacY - alpha) + rho*LacY - alpha = 0.
LacY_min = alpha/rho;
LacY = LacY_min + (alpha - LacY_min)*linspace(0, 0.999999, 3000).^2;

% Include both turning points, where the slope of beta^2 versus LacY is zero.
fold_LacY = [];
if rho > 9
    fold_LacY = alpha*((rho + 3) + [-1 1]*sqrt((rho - 1)*(rho - 9)))/(4*rho);
end
LacY = sort([LacY, fold_LacY]);

% For each LacY value, solve for beta and convert it to external TMG.
betaSquared = (rho*LacY - alpha)./(LacY.^2.*(alpha - LacY));
beta = sqrt(max(0, betaSquared));
T_external = (beta/0.123).^(1/0.6);

% Plot
figure('Name', 'Lac operon S-curve', 'NumberTitle', 'off', 'WindowStyle', 'docked')
if isempty(fold_LacY)
    semilogy(T_external, LacY, '-', 'LineWidth', 2)
    legend('Stable', 'Location', 'best')
else
    % The middle branch is unstable. Include each fold in both adjoining lines.
    middle = LacY >= fold_LacY(1) & LacY <= fold_LacY(2);
    stable_LacY = LacY;
    stable_LacY(LacY > fold_LacY(1) & LacY < fold_LacY(2)) = NaN;
    semilogy(T_external, stable_LacY, '-', T_external(middle), LacY(middle), '--', 'LineWidth', 2)
    legend('Stable', 'Unstable', 'Location', 'best')
end
xlim([0 max([40, 1.1*T_external(ismember(LacY, fold_LacY))])])
xlabel('External TMG (\muM)')
ylabel('Steady-state LacY (fluorescence units)')
title(sprintf('Lac operon S-curve (\\rho = %g)', rho))
grid on

if show_3D && exist('lac_s_curve_3d', 'file') == 2
    lac_s_curve_3d(alpha, rho, T_slice, T_external, beta, LacY, fold_LacY)
end
